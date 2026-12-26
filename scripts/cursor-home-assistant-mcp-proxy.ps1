# Lance mcp-proxy vers Home Assistant (stdio -> Streamable HTTP /api/mcp).
# Charge API_ACCESS_TOKEN et HOMEASSISTANT_URL depuis .env.home-assistant.
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path $PSScriptRoot -Parent
$envPath = Join-Path $repoRoot '.env.home-assistant'
if (-not (Test-Path $envPath)) {
  Write-Error "Fichier introuvable: $envPath"
  exit 1
}

Get-Content -LiteralPath $envPath -Encoding UTF8 | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -match '^\s*$') { return }
  $name, $value = $_ -split '=', 2
  if (-not $name) { return }
  $value = $value.Trim().Trim('"').Trim("'")
  Set-Item -Path "Env:$($name.Trim())" -Value $value
}

if (-not $env:API_ACCESS_TOKEN) {
  Write-Error 'API_ACCESS_TOKEN manquant dans .env.home-assistant'
  exit 1
}

$baseUrl = if ($env:HOMEASSISTANT_URL) { $env:HOMEASSISTANT_URL.TrimEnd('/') } else { 'http://192.168.1.51:8123' }
$mcpUrl = "$baseUrl/api/mcp"
$mcpProxy = 'C:\Users\AAA\AppData\Roaming\Python\Python312\Scripts\mcp-proxy.exe'

if (-not (Test-Path -LiteralPath $mcpProxy)) {
  Write-Error "mcp-proxy introuvable: $mcpProxy"
  exit 1
}

& $mcpProxy @('--transport=streamablehttp', '--stateless', $mcpUrl)