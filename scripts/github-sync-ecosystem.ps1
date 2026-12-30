# Commit + push automatiques des depots ecosysteme (niveau 3) avec garde-fous.
# Ne deploy pas Docker / Pi / NAS.
#
# Usage manuel :
#   .\scripts\github-sync-ecosystem.ps1              # interactif si changements sensibles
#   .\scripts\github-sync-ecosystem.ps1 -DryRun
#   .\scripts\github-sync-ecosystem.ps1 -Auto        # planificateur (pas de confirmation)
#
# Env :
#   GITHUB_SYNC_AUTO=oui        # equivalent -Auto
#   GITHUB_SYNC_IAHOME_MAIN=oui # aussi pousser main sur iahome (meme SHA que branche prod)
#
param(
    [switch]$DryRun,
    [switch]$Auto,
    [string[]]$OnlyRepo
)

$ErrorActionPreference = "Stop"

if ($env:GITHUB_SYNC_AUTO -eq "oui") { $Auto = $true }

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $line = "{0:yyyy-MM-dd HH:mm:ss} [{1}] {2}" -f (Get-Date), $Level, $Message
    Write-Host $line -ForegroundColor $(switch ($Level) {
            "WARN" { "Yellow" }; "ERR" { "Red" }; "OK" { "Green" }; default { "Gray" }
        })
    $logDir = Join-Path $env:LOCALAPPDATA "iahome\logs"
    if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
    Add-Content -Path (Join-Path $logDir "github-sync.log") -Value $line -Encoding utf8
}

function Get-EcosystemRoot {
    $docRoot = "C:\Users\AAA\Documents"
    if (Test-Path (Join-Path $docRoot "Github")) {
        return (Resolve-Path (Join-Path $docRoot "Github")).Path
    }
    $p = Join-Path $docRoot "github"
    if (Test-Path $p) { return (Resolve-Path $p).Path }
    throw "Racine introuvable : Documents\Github"
}

function Test-GhAuth {
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) { throw "GitHub CLI manquant (gh auth login)." }
    gh auth status 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "gh non connecte : gh auth login" }
}

function Test-StagedPathsSafe {
    param([string]$RepoPath)
    $names = git -C $RepoPath diff --cached --name-only 2>$null
    if (-not $names) { return $true, @() }

    $blocked = New-Object System.Collections.Generic.List[string]
    foreach ($n in $names) {
        $base = [IO.Path]::GetFileName($n).ToLowerInvariant()
        $rel = $n.Replace("\", "/")

        if ($rel -match '(^|/)node_modules/') { $blocked.Add($n); continue }
        if ($base -eq "cloudflared.exe") { $blocked.Add($n); continue }
        if ($base -eq ".env" -or ($base -like ".env.*" -and $base -notlike "*.example" -and $base -ne ".env.synology.example")) {
            $blocked.Add($n); continue
        }
        if ($base -eq "credentials.json" -and $rel -notmatch '\.example$') { $blocked.Add($n); continue }
        if ($base -like "*.pem" -and $base -ne "cacert.pem") { $blocked.Add($n); continue }
        if ($rel -match 'cloudflared/.*\.json$' -and $rel -notmatch 'credentials\.json\.example$') { $blocked.Add($n); continue }
        if ($rel -eq "traefik/acme.json") { $blocked.Add($n); continue }
    }

    if ($blocked.Count -gt 0) { return $false, $blocked }
    return $true, @()
}

function Invoke-RepoSync {
    param(
        [string]$Root,
        [hashtable]$Cfg
    )

    $name = $Cfg.Name
    $path = Join-Path $Root $Cfg.Folder
    $branch = $Cfg.Branch

    if (-not (Test-Path (Join-Path $path ".git"))) {
        Write-Log "$name : pas un depot git ($path)" "WARN"
        return
    }

    git -C $path rev-parse --is-inside-work-tree 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Log "$name : git invalide" "WARN"
        return
    }

    $current = git -C $path branch --show-current 2>$null
    if ($current -ne $branch) {
        if ($DryRun) {
            Write-Log "$name : basculerait sur $branch (actuellement $current)" "INFO"
        }
        else {
            git -C $path fetch origin $branch 2>$null | Out-Null
            git -C $path checkout $branch 2>$null | Out-Null
            if ($LASTEXITCODE -ne 0) {
                Write-Log "$name : impossible de checkout $branch" "ERR"
                return
            }
        }
    }

    if (Test-Path (Join-Path $path ".git\MERGE_HEAD")) {
        Write-Log "$name : merge en cours — saut" "WARN"
        return
    }
    if (Test-Path (Join-Path $path ".git\rebase-merge")) {
        Write-Log "$name : rebase en cours — saut" "WARN"
        return
    }

    git -C $path fetch origin 2>$null | Out-Null
    $upstream = "origin/$branch"
    $behind = 0
    $ahead = 0
    $counts = git -C $path rev-list --left-right --count "$upstream...HEAD" 2>$null
    if ($counts -match '^(\d+)\s+(\d+)$') {
        $behind = [int]$Matches[1]
        $ahead = [int]$Matches[2]
    }

    if ($behind -gt 0) {
        Write-Log "$name : en retard de $behind commit(s) sur $upstream — pull manuel requis, pas de push auto" "WARN"
        return
    }

    $dirty = git -C $path status --porcelain 2>$null
    $hasDirty = [bool]($dirty | Where-Object { $_ -match '\S' })

    if ($hasDirty) {
        if ($DryRun) {
            Write-Log "$name : committerait les changements locaux puis pousserait $branch" "INFO"
            return
        }

        git -C $path add -A
        $safe, $bad = Test-StagedPathsSafe -RepoPath $path
        if (-not $safe) {
            git -C $path reset HEAD 2>$null | Out-Null
            Write-Log "$name : fichiers refuses au commit auto : $($bad -join ', ')" "ERR"
            return
        }

        $staged = git -C $path diff --cached --name-only 2>$null
        if (-not $staged) {
            Write-Log "$name : rien a committer apres add (ignore?)" "WARN"
        }
        else {
            $msg = "chore(sync): sauvegarde automatique $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
            git -C $path commit -m $msg 2>$null | Out-Null
            if ($LASTEXITCODE -ne 0) {
                Write-Log "$name : echec commit" "ERR"
                return
            }
            Write-Log "$name : commit cree ($msg)" "OK"
            $ahead++
        }
    }

    if ($ahead -le 0) {
        Write-Log "$name : deja synchronise" "INFO"
        return
    }

    if ($DryRun) {
        Write-Log "$name : pousserait $ahead commit(s) vers origin/$branch" "INFO"
        return
    }

    git -C $path push origin "HEAD:$branch" 2>&1 | ForEach-Object { Write-Log "$name : $_" "INFO" }
    if ($LASTEXITCODE -ne 0) {
        Write-Log "$name : echec push" "ERR"
        return
    }
    Write-Log "$name : push OK ($branch, $ahead commit(s))" "OK"

    if ($name -eq "iahome" -and $env:GITHUB_SYNC_IAHOME_MAIN -eq "oui") {
        git -C $path push origin "${branch}:main" 2>&1 | ForEach-Object { Write-Log "$name [main] : $_" "INFO" }
        if ($LASTEXITCODE -eq 0) {
            Write-Log "$name : main alignee sur $branch" "OK"
        }
        else {
            Write-Log "$name : echec push main (desactivez GITHUB_SYNC_IAHOME_MAIN si non voulu)" "WARN"
        }
    }
}

# Liste blanche — un repo GitHub = un dossier sous Documents\Github
$repos = @(
    @{ Name = "iahome"; Folder = "iahome"; Branch = "fix/restore-iahome-fr-modules" }
    @{ Name = "ambiancesphotos"; Folder = "ambiancesphotos"; Branch = "main" }
    @{ Name = "portail-regispailler"; Folder = "portail-regispailler"; Branch = "ha" }
    @{ Name = "home-assistant"; Folder = "home-assistant"; Branch = "main" }
    @{ Name = "raspberry-pi"; Folder = "raspberry-pi"; Branch = "main" }
    @{ Name = "infra-maison"; Folder = "infra-maison"; Branch = "main" }
    @{ Name = "immo"; Folder = "immo"; Branch = "main" }
    @{ Name = "video-davinci"; Folder = "video-davinci"; Branch = "main" }
)

try {
    if (-not $DryRun) { Test-GhAuth }
    $root = Get-EcosystemRoot
    Write-Log "Racine ecosysteme : $root" "INFO"
    if ($DryRun) { Write-Log "Mode DryRun" "WARN" }

    foreach ($cfg in $repos) {
        if ($OnlyRepo -and ($cfg.Name -notin $OnlyRepo)) { continue }
        Invoke-RepoSync -Root $root -Cfg $cfg
    }

    Write-Log "Synchronisation terminee" "OK"
}
catch {
    Write-Log $_.Exception.Message "ERR"
    exit 1
}