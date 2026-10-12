# Passe le depot GitHub Iahome-2026 en visibilite PRIVEE (proprietaire requis).
# Pre-requis : gh auth login
$ErrorActionPreference = "Stop"

$gh = "${env:ProgramFiles}\GitHub CLI\gh.exe"
if (-not (Test-Path $gh)) {
    Write-Error "GitHub CLI introuvable. Installez gh ou utilisez le dashboard GitHub (voir docs/ARCHITECTURE-NUMERIQUE/GITHUB-ACCES-PRIVE.md)."
}

& $gh auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Connexion GitHub requise. Executez: gh auth login"
    exit 1
}

$repo = "pailler/Iahome-2026"
Write-Host "Passage en PRIVATE: $repo"
& $gh repo edit $repo --visibility private --accept-visibility-change-consequences
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$info = & $gh repo view $repo --json visibility,isPrivate,nameWithOwner | ConvertFrom-Json
Write-Host "OK: $($info.nameWithOwner) visibility=$($info.visibility) isPrivate=$($info.isPrivate)"
