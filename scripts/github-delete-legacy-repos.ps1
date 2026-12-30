# Supprime les depots GitHub hors liste ecosysteme. Necessite : gh auth refresh -h github.com -s delete_repo
$ErrorActionPreference = "Stop"

$keep = @(
    "iahome", "Iahome-2026", "ambiancesphotos", "portail-regispailler", "home-assistant",
    "raspberry-pi", "infra-maison", "immo", "video-davinci"
)

gh auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { Write-Host "gh auth login requis." -ForegroundColor Red; exit 1 }

$all = gh repo list pailler --limit 200 --json name --jq ".[].name"
$toDelete = @($all | Where-Object { $keep -notcontains $_ })

if ($toDelete.Count -eq 0) {
    Write-Host "Aucun depot hors liste a supprimer." -ForegroundColor Green
    exit 0
}

Write-Host "Depots conserves : $($keep -join ', ')" -ForegroundColor Cyan
Write-Host "`nSera supprime ($($toDelete.Count)) :" -ForegroundColor Yellow
$toDelete | ForEach-Object { Write-Host "  pailler/$_" }

if (-not $env:GITHUB_DELETE_LEGACY_CONFIRM) {
    Write-Host "`nRelancer avec : `$env:GITHUB_DELETE_LEGACY_CONFIRM='oui'; .\scripts\github-delete-legacy-repos.ps1" -ForegroundColor DarkGray
    exit 0
}

foreach ($name in $toDelete) {
    Write-Host "Suppression pailler/$name..." -ForegroundColor Cyan
    gh repo delete "pailler/$name" --yes
}

Write-Host "`nRestants :" -ForegroundColor Green
gh repo list pailler --limit 200 --json name --jq ".[].name"