# Supprime conteneurs arretes, images Docker orphelines, cache build, et builds Next locaux obsoletes.
# Ne touche pas au conteneur iahome-app en cours d execution.

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

$runningBuild = $null
try {
  $runningBuild = docker exec iahome-app cat /app/.next/BUILD_ID 2>$null
  Write-Host "Build actif (iahome-app): $runningBuild" -ForegroundColor Green
} catch {
  Write-Host "iahome-app non joignable — aucune verification BUILD_ID." -ForegroundColor Yellow
}

Write-Host "Prune conteneurs arretes..." -ForegroundColor Cyan
docker container prune -f | Out-Null

Write-Host "Prune images pendantes (dangling)..." -ForegroundColor Cyan
docker image prune -f | Out-Null

Write-Host "Prune cache build Docker..." -ForegroundColor Cyan
docker builder prune -af | Out-Null

if (Test-Path ".next/static") {
  $keep = if ($runningBuild) { $runningBuild.Trim() } else { (Get-Content ".next/BUILD_ID" -ErrorAction SilentlyContinue) }
  Get-ChildItem ".next/static" -Directory -Filter "build-*" -ErrorAction SilentlyContinue | ForEach-Object {
    if ($keep -and $_.Name -eq $keep) { return }
    Write-Host "Suppression dossier Next obsolete: $($_.Name)" -ForegroundColor DarkGray
    Remove-Item -Recurse -Force $_.FullName
  }
}

Write-Host "Termine. Pour deployer: branche fix/restore-iahome-fr-modules puis scripts/deploy-iahome-app.ps1" -ForegroundColor Green