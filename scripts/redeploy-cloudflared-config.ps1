# Copie cloudflare-active-config.yml -> C:\ProgramData\cloudflared\config.yml
# Conserve credentials-file du fichier live, puis redemarre le service cloudflared.
# Executer en administrateur.

$ErrorActionPreference = "Stop"
$liveConfig = "C:\ProgramData\cloudflared\config.yml"
$sourceConfig = Join-Path (Split-Path -Parent $PSScriptRoot) "cloudflare-active-config.yml"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator
)
if (-not $isAdmin) {
    Write-Host "Relance avec elevation UAC..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -NoExit -File `"$PSCommandPath`"" -Verb RunAs
    exit
}

if (-not (Test-Path $sourceConfig)) {
    Write-Host "Source introuvable: $sourceConfig" -ForegroundColor Red
    exit 1
}

$credLine = "credentials-file: C:\Windows\System32\config\systemprofile\.cloudflared\02a960c5-edd6-4b3f-844f-410b16247262.json"
if (Test-Path $liveConfig) {
    $m = Select-String -Path $liveConfig -Pattern "^credentials-file:" | Select-Object -First 1
    if ($m) { $credLine = $m.Line.TrimEnd() }
    Copy-Item $liveConfig "$liveConfig.bak-$(Get-Date -Format 'yyyyMMdd-HHmmss')" -Force
}

$content = Get-Content $sourceConfig -Raw -Encoding UTF8
$content = $content -replace "(?m)^credentials-file:.*$", $credLine

if (Test-Path $liveConfig) {
    $old = Get-Content $liveConfig -Raw
    if ($old -match '(?s)(  # Scrutiny SMART.*?tcpKeepAlive: 30s\r?\n\r?\n)') {
        if ($content -notmatch 'scrutiny\.regispailler\.fr') {
            $content = $content -replace "(?m)(  # Uptime Kuma.*?\r?\n\r?\n)", "`$1$($Matches[1])"
        }
    }
}

[System.IO.File]::WriteAllText($liveConfig, $content.TrimEnd() + "`r`n", [System.Text.UTF8Encoding]::new($false))

Write-Host "Config ecrite: $liveConfig" -ForegroundColor Green

$svc = Get-Service -Name "cloudflared" -ErrorAction SilentlyContinue
if ($svc) {
    Restart-Service -Name "cloudflared" -Force
    Start-Sleep -Seconds 2
    $svc.Refresh()
    Write-Host "Service cloudflared: $($svc.Status)" -ForegroundColor $(if ($svc.Status -eq 'Running') { 'Green' } else { 'Red' })
} else {
    Write-Host "Service cloudflared absent — demarrage manuel requis." -ForegroundColor Yellow
}