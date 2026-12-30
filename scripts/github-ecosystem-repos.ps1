# Cree les depots GitHub prives de l'ecosysteme + topics. Ne deploy pas la prod.
# Pre-requis : gh auth login  (compte pailler)
$ErrorActionPreference = "Stop"

function Ensure-Gh {
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) {
        Write-Host "Installez GitHub CLI : https://cli.github.com/" -ForegroundColor Red
        exit 1
    }
    gh auth status 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Executez d'abord : gh auth login" -ForegroundColor Red
        exit 1
    }
}

function Test-GhRepo {
    param([string]$Name)
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    gh api "repos/pailler/$Name" --silent 2>$null | Out-Null
    $ok = $LASTEXITCODE -eq 0
    $ErrorActionPreference = $prev
    return $ok
}

function New-GhRepoPrivate {
    param([string]$Name, [string]$Description)
    if (Test-GhRepo $Name) {
        Write-Host "Existe deja : pailler/$Name" -ForegroundColor DarkGray
        return
    }
    Write-Host "Creation pailler/$Name (prive)..." -ForegroundColor Cyan
    gh repo create $Name --private --description $Description
}

function Set-GhTopics {
    param([string]$Name, [string[]]$Topics)
    $joined = $Topics -join ","
    Write-Host "Topics $Name -> $joined" -ForegroundColor Gray
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    foreach ($t in $Topics) {
        gh repo edit "pailler/$Name" --add-topic $t 2>$null | Out-Null
    }
    $ErrorActionPreference = $prev
}

$projects = @(
    @{
        Name        = "iahome"
        Description = "Site iahome.fr — Next.js / Docker iahome-app"
        Topics      = @("web")
        LocalPath   = "C:\Users\AAA\Documents\iahome"
        Remote      = "https://github.com/pailler/Iahome-2026.git"
        SkipCreate  = $true
        Note        = "Renommer Iahome-2026 en iahome sur GitHub si besoin ; voir docs/ecosystem/GITHUB-REPOS.md"
    },
    @{
        Name        = "ambiancesphotos"
        Description = "Site ambiancesphotos.fr — code sans photos originales"
        Topics      = @("web", "media")
        LocalPath   = "C:\Users\AAA\Documents\ambiancesphotos"
        Remote      = "https://github.com/pailler/ambiancesphotos.git"
    },
    @{
        Name        = "portail-regispailler"
        Description = "Portail regispailler.fr — nginx local :8880"
        Topics      = @("web")
        LocalPath   = "C:\Users\AAA\Documents\portail"
        Remote      = "https://github.com/pailler/portail-regispailler.git"
        SkipCreate  = $true
    },
    @{
        Name        = "home-assistant"
        Description = "Configuration HA — packages YAML et automatisations"
        Topics      = @("domotique")
        LocalPath   = "C:\Users\AAA\Documents\home-assistant"
        Remote      = "https://github.com/pailler/home-assistant.git"
    },
    @{
        Name        = "raspberry-pi"
        Description = "Scripts et notes installation Raspberry Pi mur / kiosque"
        Topics      = @("domotique")
        LocalPath   = "C:\Users\AAA\Documents\raspberry-pi"
        Remote      = "https://github.com/pailler/raspberry-pi.git"
    },
    @{
        Name        = "infra-maison"
        Description = "Scripts PC, tunnel Cloudflare, documentation reseau local"
        Topics      = @("domotique")
        LocalPath   = "C:\Users\AAA\Documents\infra-maison"
        Remote      = "https://github.com/pailler/infra-maison.git"
    },
    @{
        Name        = "immo"
        Description = "Outils immo.regispailler.fr — code et deploy NAS"
        Topics      = @("web")
        LocalPath   = "C:\Users\AAA\Documents\immo"
        Remote      = "https://github.com/pailler/immo.git"
    },
    @{
        Name        = "video-davinci"
        Description = "DaVinci Resolve — scripts, LUT, preregles, exports projet legers"
        Topics      = @("media")
        LocalPath   = "C:\Users\AAA\Documents\video-davinci"
        Remote      = "https://github.com/pailler/video-davinci.git"
    }
)

Ensure-Gh

foreach ($p in $projects) {
    Write-Host "`n=== $($p.Name) ===" -ForegroundColor Cyan
    if ($p.Note) { Write-Host $p.Note -ForegroundColor Yellow }
    if (-not $p.SkipCreate) {
        New-GhRepoPrivate -Name $p.Name -Description $p.Description
    }
    elseif (-not (Test-GhRepo $p.Name)) {
        Write-Host "Depot attendu manquant sur GitHub : $($p.Name) (SkipCreate) — verifiez Iahome-2026 / portail" -ForegroundColor Yellow
    }
    if (Test-GhRepo $p.Name) {
        Set-GhTopics -Name $p.Name -Topics $p.Topics
    }
    elseif ($p.Name -eq "iahome" -and (Test-GhRepo "Iahome-2026")) {
        Set-GhTopics -Name "Iahome-2026" -Topics $p.Topics
        Write-Host "Topics appliques sur Iahome-2026 (en attendant renommage iahome)" -ForegroundColor Gray
    }

    $local = $p.LocalPath
    if (-not (Test-Path $local)) {
        Write-Host "Dossier local absent : $local" -ForegroundColor Yellow
        continue
    }
    $readme = Join-Path $local "README.md"
    if (-not (Test-Path $readme)) {
        Write-Host "README manquant : $readme" -ForegroundColor Yellow
        continue
    }
    Push-Location $local
  try {
        if (-not (Test-Path ".git")) {
            Write-Host "git init dans $local" -ForegroundColor Green
            git init -b main
        }
        $hasOrigin = $false
        $prevEa = $ErrorActionPreference
        $ErrorActionPreference = "SilentlyContinue"
        git remote get-url origin 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) { $hasOrigin = $true }
        $ErrorActionPreference = $prevEa
        if (-not $hasOrigin) {
            git remote add origin $p.Remote
            Write-Host "remote origin ajoute" -ForegroundColor Green
        }
        Write-Host "Pour premier push : cd $local ; git add README.md .gitignore ; git commit -m 'docs: README et gitignore' ; git push -u origin main" -ForegroundColor DarkGray
    }
    finally {
        Pop-Location
    }
}

Write-Host "`nTermine. Aucun deploy Docker lance." -ForegroundColor Green