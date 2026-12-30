# Lecture seule : classe les branches du depot (iahome vs pi/ha vs divers).
# Ne modifie pas git, ne deploy pas, ne checkout pas.
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

$current = (git rev-parse --abbrev-ref HEAD).Trim()
$prodBranch = "fix/restore-iahome-fr-modules"

function Test-BranchPattern {
    param([string]$Name, [string[]]$Patterns)
    foreach ($p in $Patterns) {
        if ($Name -match $p) { return $true }
    }
    return $false
}

$piHa = @(
    "^cursor/pi-",
    "^cursor/youtube-pi",
    "^cursor/bose-",
    "^cursor/ha-",
    "^ha$",
    "^remotes/origin/ha$"
)
$iahomeResend = @(
    "^resend$",
    "^remotes/origin/resend$"
)
$iahomeFeature = @(
    "^iahome/",
    "^feature/",
    "^cursor/iahome-",
    "vote",
    "photobooth",
    "essentiels-vote",
    "integrate-ecosysteme",
    "setup-dev-environment",
    "card-vote",
    "^main$",
    "^master$",
    "^remotes/origin/main$"
)
$prodOnly = @(
    "^fix/restore-iahome-fr-modules",
    "^remotes/origin/fix/restore-iahome-fr-modules"
)

$all = git branch -a | ForEach-Object { $_.Trim() -replace "^\* ", "" } | Sort-Object -Unique
$buckets = @{
    "PROD iahome (ne pas renommer)" = [System.Collections.Generic.List[string]]::new()
    "iahome resend (merge only)"    = [System.Collections.Generic.List[string]]::new()
    "iahome (features / merge)"     = [System.Collections.Generic.List[string]]::new()
    "Pi / HA (hors iahome-app)"     = [System.Collections.Generic.List[string]]::new()
    "Autre"                         = [System.Collections.Generic.List[string]]::new()
}

foreach ($b in $all) {
    if ($b -match "HEAD ->") { continue }
    if (Test-BranchPattern $b $prodOnly) {
        $buckets["PROD iahome (ne pas renommer)"].Add($b)
    }
    elseif (Test-BranchPattern $b $iahomeResend) {
        $buckets["iahome resend (merge only)"].Add($b)
    }
    elseif (Test-BranchPattern $b $piHa) {
        $buckets["Pi / HA (hors iahome-app)"].Add($b)
    }
    elseif (Test-BranchPattern $b $iahomeFeature) {
        $buckets["iahome (features / merge)"].Add($b)
    }
    else {
        $buckets["Autre"].Add($b)
    }
}

Write-Host ""
Write-Host "=== Rapport branches (lecture seule) ===" -ForegroundColor Cyan
Write-Host "Branche courante : $current"
if ($current -eq $prodBranch) {
    Write-Host "OK pour travail site si deploy non lance sans demande." -ForegroundColor Green
}
elseif (Test-BranchPattern $current $piHa) {
    Write-Host "ATTENTION: branche Pi/HA — ne pas deploy iahome-app." -ForegroundColor Yellow
}
else {
    Write-Host "Verifier le projet avant deploy (voir docs/iahome/GIT-BRANCHES.md)." -ForegroundColor Yellow
}
Write-Host ""

foreach ($key in @("PROD iahome (ne pas renommer)", "iahome resend (merge only)", "iahome (features / merge)", "Pi / HA (hors iahome-app)", "Autre")) {
    $list = $buckets[$key]
    Write-Host "--- $key ($($list.Count)) ---" -ForegroundColor Cyan
    foreach ($item in $list) { Write-Host "  $item" }
    Write-Host ""
}

Write-Host "Deploy prod iahome : uniquement sur '$prodBranch' + scripts/deploy-iahome-app.ps1 (sur demande utilisateur)." -ForegroundColor DarkGray