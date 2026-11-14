# Déploie minuteur 1 h → ecranmural sur rasp5.
$ErrorActionPreference = "Stop"
$Key = "$env:USERPROFILE\.ssh\id_ed25519_rasp5"
$Ssh = "rasp5@192.168.1.56"
$Dir = $PSScriptRoot

scp -i $Key `
  "$Dir\kiosk-ecranmural-idle-touch.sh" `
  "$Dir\kiosk-ecranmural-idle-watch.sh" `
  "$Dir\rasp5-kiosk-ecranmural-idle-install.sh" `
  "${Ssh}:~/bin/"

ssh -i $Key $Ssh "bash -lc 'sed -i \"s/\r$//\" ~/bin/rasp5-kiosk-ecranmural-idle-install.sh; chmod +x ~/bin/rasp5-kiosk-ecranmural-idle-install.sh; ~/bin/rasp5-kiosk-ecranmural-idle-install.sh'"
Write-Host "Minuteur ecranmural 3600 s déployé." -ForegroundColor Green