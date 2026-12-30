# Deplace les clones ecosysteme vers Documents\github (idempotent).
$ErrorActionPreference = "Stop"
$docRoot = "C:\Users\AAA\Documents"
$destRoot = if (Test-Path (Join-Path $docRoot "Github")) {
    (Resolve-Path (Join-Path $docRoot "Github")).Path
}
else {
    $p = Join-Path $docRoot "github"
    if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p | Out-Null }
    (Resolve-Path $p).Path
}

$moves = @(
    @{ Source = Join-Path $docRoot "ambiancesphotos"; Target = Join-Path $destRoot "ambiancesphotos" },
    @{ Source = Join-Path $docRoot "portail"; Target = Join-Path $destRoot "portail-regispailler" },
    @{ Source = Join-Path $docRoot "home-assistant"; Target = Join-Path $destRoot "home-assistant" },
    @{ Source = Join-Path $docRoot "raspberry-pi"; Target = Join-Path $destRoot "raspberry-pi" },
    @{ Source = Join-Path $docRoot "infra-maison"; Target = Join-Path $destRoot "infra-maison" },
    @{ Source = Join-Path $docRoot "video-davinci"; Target = Join-Path $destRoot "video-davinci" },
    @{ Source = Join-Path $docRoot "iahome"; Target = Join-Path $destRoot "iahome"; Last = $true }
)

foreach ($m in $moves) {
    if (-not (Test-Path $m.Source)) {
        if (Test-Path $m.Target) {
            Write-Host "OK (deja en place): $($m.Target)" -ForegroundColor DarkGray
        }
        else {
            Write-Host "Absent, clone GitHub..." -ForegroundColor Yellow
            $repoName = Split-Path $m.Target -Leaf
            if ($repoName -eq "iahome") { $repoName = "Iahome-2026" }
            gh repo clone "pailler/$repoName" $m.Target -- --branch main 2>$null
            if ($repoName -eq "Iahome-2026" -and (Test-Path $m.Target)) {
                Push-Location $m.Target
                git fetch origin fix/restore-iahome-fr-modules 2>$null
                git checkout fix/restore-iahome-fr-modules 2>$null
                Pop-Location
            }
        }
        continue
    }
    if (Test-Path $m.Target) {
        Write-Host "Cible existe deja, saut: $($m.Target) (source encore $($m.Source))" -ForegroundColor Yellow
        continue
    }
    Write-Host "Deplacement $($m.Source) -> $($m.Target)" -ForegroundColor Cyan
    try {
        Move-Item -LiteralPath $m.Source -Destination $m.Target -ErrorAction Stop
    }
    catch {
        if (Test-Path $m.Target) { throw }
        Write-Host "Dossier utilise — jonction $($m.Target) -> $($m.Source)" -ForegroundColor Yellow
        New-Item -ItemType Junction -Path $m.Target -Target $m.Source | Out-Null
    }
}

# immo : ancien clone iahome lourd -> archive, clone README seul
$immoSrc = Join-Path $docRoot "immo"
$immoDst = Join-Path $destRoot "immo"
if (Test-Path $immoDst) {
    Write-Host "immo deja: $immoDst" -ForegroundColor DarkGray
}
elseif (Test-Path $immoSrc) {
    if (-not (Test-Path $immoDst)) {
        Write-Host "Clone pailler/immo (ancien dossier Documents\immo a archiver a la main)..." -ForegroundColor Cyan
        gh repo clone pailler/immo $immoDst
    }
}
else {
    gh repo clone pailler/immo $immoDst
}

Write-Host "`nTermine. Racine: $destRoot" -ForegroundColor Green
Write-Host "Ouvrez Cursor sur: $destRoot\iahome (branche prod restore apres clone iahome)." -ForegroundColor DarkGray