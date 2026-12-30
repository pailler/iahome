# Enregistre une tache planifiee Windows : sync GitHub ecosysteme toutes les heures (niveau 3).
# Executer une fois en PowerShell admin si Register-ScheduledTask exige des droits eleves.
param(
    [int]$IntervalMinutes = 60
)

$ErrorActionPreference = "Stop"

$iahome = "C:\Users\AAA\Documents\iahome"
if (Test-Path "C:\Users\AAA\Documents\Github\iahome") {
    $iahome = (Resolve-Path "C:\Users\AAA\Documents\Github\iahome").Path
}

$scriptPath = Join-Path $iahome "scripts\github-sync-ecosystem.ps1"
if (-not (Test-Path $scriptPath)) {
    throw "Script introuvable : $scriptPath"
}

$taskName = "IAHome-GitHub-Ecosystem-Sync"
$arg = "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" -Auto"

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $arg -WorkingDirectory $iahome
# RepetitionDuration : max pratique ~365 jours (eviter TimeSpan::MaxValue).
$startAt = (Get-Date).AddMinutes(2)
$trigger = New-ScheduledTaskTrigger -Once -At $startAt -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) -RepetitionDuration (New-TimeSpan -Days 365)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew

$existing = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existing) {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    Write-Host "Ancienne tache supprimee : $taskName" -ForegroundColor Yellow
}

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description "Commit+push auto des repos pailler sous Documents\Github (garde-fous github-sync-ecosystem.ps1)" | Out-Null

Write-Host "Tache creee : $taskName (toutes les $IntervalMinutes min)" -ForegroundColor Green
Write-Host "Logs : $env:LOCALAPPDATA\iahome\logs\github-sync.log" -ForegroundColor DarkGray
Write-Host "Test manuel : .\scripts\github-sync-ecosystem.ps1 -DryRun" -ForegroundColor DarkGray