# Démarre le back-end puis l'interface, chacun dans sa fenêtre.
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

Write-Host "Ouverture du back-end..." -ForegroundColor Cyan
Start-Process -FilePath "powershell.exe" `
    -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$root\scripts\start-backend.ps1`"" `
    -WorkingDirectory $root

Write-Host "Attente de l'API sur le port 8080..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 1
    $connection = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
    if ($connection) {
        $ready = $true
        break
    }
}

if (-not $ready) {
    Write-Warning "L'API ne répond pas encore. L'interface démarre quand même ; vérifiez la fenêtre du back-end."
}

Write-Host "Ouverture de l'interface..." -ForegroundColor Cyan
Start-Process -FilePath "powershell.exe" `
    -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$root\scripts\start-frontend.ps1`"" `
    -WorkingDirectory $root

Start-Sleep -Seconds 3
Start-Process "http://localhost:4200"

Write-Host ""
Write-Host "AquaFacture est en cours de démarrage." -ForegroundColor Green
Write-Host "  Interface : http://localhost:4200"
Write-Host "  API       : http://localhost:8080/api"
