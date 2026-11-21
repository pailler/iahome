# Recopie cloudflare-active-config.yml vers C:\ProgramData\cloudflared\config.yml
# en conservant credentials-file du service Windows. À exécuter en administrateur.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'cloudflare-active-config.yml'
$dst = 'C:\ProgramData\cloudflared\config.yml'

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
  [Security.Principal.WindowsBuiltInRole]::Administrator
)
if (-not $isAdmin) {
  Write-Host 'Elevation UAC requise...' -ForegroundColor Yellow
  Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -File `"$PSCommandPath`"" -Verb RunAs
  exit
}

if (-not (Test-Path $src)) { throw "Source introuvable : $src" }

$cred = 'C:\Windows\System32\config\systemprofile\.cloudflared\02a960c5-edd6-4b3f-844f-410b16247262.json'
if (Test-Path $dst) {
  $line = Get-Content $dst | Where-Object { $_ -match '^\s*credentials-file:' } | Select-Object -First 1
  if ($line -match 'credentials-file:\s*(.+)') { $cred = $Matches[1].Trim() }
}

$body = Get-Content $src -Raw
$body = $body -replace 'credentials-file:\s*.+', "credentials-file: $cred"
Set-Content -Path $dst -Value $body -Encoding utf8
Write-Host "OK — $dst mis à jour (IP LAN depuis repo)" -ForegroundColor Green

Restart-Service cloudflared -Force
Start-Sleep 2
$s = Get-Service cloudflared
Write-Host "Service cloudflared : $($s.Status)" -ForegroundColor $(if ($s.Status -eq 'Running') { 'Green' } else { 'Yellow' })