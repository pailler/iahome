$base = "https://iahome.fr"
$slugs = 'administration','ai-detector','animagine-xl','apprendre-autrement','birefnet','code-learning','comfyui','cogstudio','florence-2','hi3dgen','home-assistant','hunyuan3d','librespeed','meeting-reports','metube','musetalk','photo-vivante','pdf','photobooth','photomaker','prompt-generator','cv-generator','psitransfer','qrcodes','ruinedfooocus','sentinelle-numerique','stablediffusion','voice-isolation','tts','vote','reveil-intelligent','resas-system','whisper'
$paths = "/","/applis","/applications","/formation","/formations","/blog","/contact","/about","/marketing","/avantages","/pricing2","/essentiels","/modules","/community","/terms","/privacy","/cookies","/aide-aux-debutants","/entreprises/former","/entreprises/developper","/sitemap.xml","/robots.txt"
$paths = @($paths) + ($slugs | ForEach-Object { "/card/$_" }) + @("/product-landing/tts","/product-landing/pdf","/tts","/pdf","/birefnet","/product-landing/birefnet")
$failures = @()
foreach ($p in $paths) {
  $status = (curl.exe -sI --max-time 18 "$base$p" 2>&1 | Select-String "^HTTP" | Select-Object -First 1).ToString().Trim()
  if ($status -match "404|500|502|503") { $failures += "$p -> $status" }
}
if ($failures.Count) { Write-Host "FAILURES:"; $failures } else { Write-Host "POST-DEPLOY: $($paths.Count) URLs — aucun 404/5xx" }
