# Supprime la redirection Cloudflare whisper.iahome.fr -> tts.iahome.fr (308).
# Symptôme : curl -sI https://whisper.iahome.fr/ -> Location: https://tts.iahome.fr/
# Le tunnel et whisper-webui (:8093) sont OK — c'est une règle edge (Bulk / Redirect Rules).

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env.production.local'
$zoneId = '8e3782f7423cf8735c045eeabf8c6cf5'

function Get-CfToken {
  foreach ($line in Get-Content $envFile) {
    if ($line -match '^CLOUDFLARE_API_TOKEN=(cfat_[^\s]+)') { return $Matches[1] }
  }
  return $null
}

$token = Get-CfToken
if (-not $token) {
  Write-Host 'Token cfat_ manquant dans .env.production.local' -ForegroundColor Red
  exit 1
}

$headers = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

Write-Host 'Recherche des rulesets redirect...' -ForegroundColor Cyan
$phases = @('http_request_redirect', 'http_request_dynamic_redirect')
$found = $false

foreach ($phase in $phases) {
  try {
    $entry = Invoke-RestMethod `
      -Uri "https://api.cloudflare.com/client/v4/zones/$zoneId/rulesets/phases/$phase/entrypoint" `
      -Headers $headers -Method Get
  } catch {
    Write-Host "  $phase : acces refuse ($($_.Exception.Message))" -ForegroundColor Yellow
    continue
  }
  if (-not $entry.result.rules) { continue }
  foreach ($rule in $entry.result.rules) {
    $json = $rule | ConvertTo-Json -Depth 12 -Compress
    if ($json -notmatch 'whisper') { continue }
    Write-Host "  Regle whisper dans $phase (id=$($rule.id))" -ForegroundColor Yellow
    $found = $true
    $rule.enabled = $false
    $patchBody = @{ rules = @($rule) } | ConvertTo-Json -Depth 12
    try {
      Invoke-RestMethod `
        -Uri "https://api.cloudflare.com/client/v4/zones/$zoneId/rulesets/$($entry.result.id)" `
        -Headers $headers -Method Patch -Body $patchBody | Out-Null
      Write-Host '  -> regle desactivee' -ForegroundColor Green
    } catch {
      Write-Host "  -> echec patch: $($_.Exception.Message)" -ForegroundColor Red
    }
  }
}

if (-not $found) {
  Write-Host @'

Aucune regle API trouvee (permissions ou Bulk Redirect hors rulesets).

Dashboard manuel :
  1. https://dash.cloudflare.com -> iahome.fr
  2. Rules -> Redirect Rules OU Bulk Redirects
  3. Supprimer ou desactiver toute regle whisper.iahome.fr -> tts.iahome.fr
  4. Attendre 1 min puis : curl -sI https://whisper.iahome.fr/
     Attendu : 302 vers iahome.fr/encours?error=direct_access_denied (worker)

'@ -ForegroundColor Cyan
}

Write-Host 'Test public...' -ForegroundColor Cyan
curl.exe -sI --max-time 15 https://whisper.iahome.fr/ 2>$null | Select-String -Pattern 'HTTP|Location' | ForEach-Object { $_.Line }