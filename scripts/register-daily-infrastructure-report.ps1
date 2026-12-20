<#
.SYNOPSIS
  Enregistre le rapport infrastructure quotidien à 09:00 Europe/Paris.
#>

param(
    [string]$RunTime = "09:00",
    [string]$Recipient = "formateur_tic@hotmail.com",
    [string]$TaskName = "IAHome-Diagnostic-Quotidien"
)

$ErrorActionPreference = "Stop"

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$scriptPath = Join-Path $ProjectRoot "scripts\daily-infrastructure-report.mjs"
$node = (Get-Command node -ErrorAction Stop).Source
$logDir = Join-Path $ProjectRoot "logs"
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir | Out-Null
}
$logFile = Join-Path $logDir "daily-infrastructure-report.log"

if (-not (Test-Path $scriptPath)) {
    throw "Script introuvable : $scriptPath"
}

Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue

$action = New-ScheduledTaskAction -Execute $node `
    -Argument "`"$scriptPath`" --email=$Recipient" `
    -WorkingDirectory $ProjectRoot

$trigger = New-ScheduledTaskTrigger -Daily -At $RunTime

$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit ([TimeSpan]::FromMinutes(15))

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Description "Diagnostic quotidien IAHome, portail, domotique, NAS et services publics" `
    -User "$env:USERDOMAIN\$env:USERNAME" `
    -RunLevel Highest | Out-Null

Write-Host "Tache '$TaskName' enregistrée à $RunTime."
Write-Host "Destinataire : $Recipient"
Write-Host "Test manuel : node scripts\daily-infrastructure-report.mjs"
