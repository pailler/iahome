<#
.SYNOPSIS
    Demarre iahome en mode production Docker (sans rebuild).
.DESCRIPTION
    Si le conteneur existe deja, le demarre. Sinon, le cree et demarre.
    Utile apres un redemarrage Windows ou si les conteneurs ont ete arretes.
.EXAMPLE
    .\scripts\start-iahome.ps1
#>

$ProjectRoot = if ($PSScriptRoot) {
    Split-Path -Parent (Resolve-Path $PSScriptRoot)
} else {
    Get-Location
}
if (-not (Test-Path (Join-Path $ProjectRoot "docker-compose.prod.yml"))) {
    $ProjectRoot = Get-Location
}
Set-Location $ProjectRoot

Write-Host "`nDemarrage iahome + apprendre-autrement + vote + reveil..." -ForegroundColor Cyan
$result = docker compose -f docker-compose.prod.yml up -d iahome-app apprendre-autrement 2>&1
$prodOk = $LASTEXITCODE -eq 0
$null = docker compose -f docker-compose.vote.yml up -d 2>&1
$voteOk = $LASTEXITCODE -eq 0
$null = docker compose -f docker-compose.reveil.yml up -d 2>&1
$reveilOk = $LASTEXITCODE -eq 0
if ($prodOk) {
    Write-Host "[OK] iahome - http://localhost:3000" -ForegroundColor Green
    Write-Host "[OK] apprendre-autrement (port 9001 uniquement sur le reseau Docker, pas sur l'hote)" -ForegroundColor Green
    if ($voteOk) {
        Write-Host "[OK] vote en ligne - http://localhost:7890 (proxy iahome.fr/vote/embed)" -ForegroundColor Green
    } else {
        Write-Host "[AVERT] vote non demarre — docker compose -f docker-compose.vote.yml up -d --build" -ForegroundColor Yellow
    }
    if ($reveilOk) {
        Write-Host "[OK] reveil intelligent - http://localhost:7891 (proxy iahome.fr/reveil/embed)" -ForegroundColor Green
    } else {
        Write-Host "[AVERT] reveil intelligent non demarre — docker compose -f docker-compose.reveil.yml up -d --build" -ForegroundColor Yellow
    }
    Write-Host "     Logs: docker logs -f iahome-app | docker logs -f iahome-vote | docker logs -f iahome-reveil" -ForegroundColor Gray
    $gpuScript = Join-Path $PSScriptRoot "start-matrix-forge-ruinedfooocus.ps1"
    if (Test-Path -LiteralPath $gpuScript) {
        Write-Host "`nApps GPU (RuinedFooocus :7870, Forge :7880 si inactifs)..." -ForegroundColor Cyan
        & $gpuScript
        Write-Host "     RuinedFooocus : attendre ~1 min avant l'iframe (Gradio)" -ForegroundColor Gray
    }
} else {
    Write-Host "[X] Erreur: $result" -ForegroundColor Red
    Write-Host "    Si l'image n'existe pas, lancez d'abord: .\scripts\redeploy-prod-full.ps1" -ForegroundColor Yellow
    Write-Host "    Vote: docker compose -f docker-compose.vote.yml up -d --build" -ForegroundColor Yellow
    Write-Host "    Reveil: docker compose -f docker-compose.reveil.yml up -d --build" -ForegroundColor Yellow
}
Write-Host ""
