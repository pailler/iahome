# Utilitaires ports TCP (scripts de démarrage IAHome).

function Test-PortInUse {
    param([int]$Port)
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  return $null -ne $conn
}

function Stop-ListenersOnPort {
    param(
        [int]$Port,
        [switch]$Quiet
    )
  $pids = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
      Select-Object -ExpandProperty OwningProcess -Unique)
  $stopped = 0
  foreach ($pid in $pids) {
      if ($pid -le 4) { continue }
      try {
          Stop-Process -Id $pid -Force -ErrorAction Stop
          $stopped++
          if (-not $Quiet) {
              Write-Host "  Arrêt PID $pid (port $Port)" -ForegroundColor Yellow
          }
      } catch {
          if (-not $Quiet) {
              Write-Host "  Impossible d'arrêter PID $pid : $($_.Exception.Message)" -ForegroundColor DarkYellow
          }
      }
  }
  return $stopped
}