# Reconstruction radicale iahome.fr
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$compose = Join-Path $root "docker-compose.prod.yml"

Write-Host "=== Libere port 3000 (Node hors Docker) ===" -ForegroundColor Cyan
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess } | Sort-Object -Unique | ForEach-Object {
  $p = Get-Process -Id $_ -ErrorAction SilentlyContinue
  if ($p -and $p.Path -like "*node*") { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
}

if (docker ps -q -f name=iahome-app) {
  $bak = Join-Path $root (".next.backup-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
  New-Item -ItemType Directory -Force -Path $bak | Out-Null
  docker cp iahome-app:/app/.next/. $bak 2>$null
  Write-Host "Backup .next -> $bak"
}

$env:DOCKER_BUILDKIT = "1"
docker compose -f $compose build --no-cache iahome-app
if ($LASTEXITCODE -ne 0) { throw "build failed" }
docker compose -f $compose up -d --force-recreate --no-deps iahome-app
Write-Host "OK — iahome-app redeploye" -ForegroundColor Green
