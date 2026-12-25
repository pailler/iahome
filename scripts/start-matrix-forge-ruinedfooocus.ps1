# Démarre Forge (IAHome :7880) et RuinedFooocus (:7870) hors console Stability Matrix.
# Prérequis : Stability Matrix installé, junctions modèles OK (voir repair dans le chat agent).

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "port-utils.ps1")

$SmRoot = Join-Path $env:USERPROFILE "Documents\StabilityMatrix-win-x64\Data"
$ForgeDir = Join-Path $SmRoot "Packages\Stable Diffusion WebUI Forge - Neo"
$RfDir = Join-Path $SmRoot "Packages\RuinedFooocus"
$ForgePy = Join-Path $ForgeDir "venv\Scripts\python.exe"
$RfPy = Join-Path $RfDir "venv\Scripts\python.exe"

function Start-GpuAppIfFree {
    param([string]$Name, [string]$PythonExe, [string]$WorkDir, [string]$Arguments, [int]$Port)
    if (-not (Test-Path $PythonExe)) {
        Write-Host "[SKIP] $Name : Python introuvable ($PythonExe)" -ForegroundColor Yellow
        return
    }
    if (Test-PortInUse -Port $Port) {
        Write-Host "[OK]   $Name : déjà actif sur le port $Port" -ForegroundColor Green
        return
    }
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $PythonExe
    $psi.Arguments = $Arguments
    $psi.WorkingDirectory = $WorkDir
    $psi.UseShellExecute = $true
    $p = [System.Diagnostics.Process]::Start($psi)
    Write-Host "[OK]   $Name démarré (port $Port, PID $($p.Id))" -ForegroundColor Green
}

Start-GpuAppIfFree -Name "Stable Diffusion (Forge)" -PythonExe $ForgePy -WorkDir $ForgeDir `
    -Arguments "launch.py --port 7880 --server-name 0.0.0.0 --skip-python-version-check" -Port 7880

Start-GpuAppIfFree -Name "RuinedFooocus" -PythonExe $RfPy -WorkDir $RfDir `
    -Arguments "launch.py --port 7870 --listen --nobrowser" -Port 7870

Write-Host "`nVérification locale :" -ForegroundColor Cyan
Write-Host "  Forge          http://127.0.0.1:7880/"
Write-Host "  RuinedFooocus  http://127.0.0.1:7870/"