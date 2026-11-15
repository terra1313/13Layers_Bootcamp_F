# Démarre l'interface Angular sur http://localhost:4200.
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $root "frontend"

Push-Location $frontend
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "Installation des dépendances..." -ForegroundColor Cyan
        & npm.cmd install --no-audit --no-fund
    }

    Write-Host "Démarrage de l'interface sur http://localhost:4200" -ForegroundColor Green
    & npm.cmd start
}
finally {
    Pop-Location
}
