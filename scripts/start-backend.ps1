# Démarre l'API AquaFacture en profil dev (PostgreSQL + données de démonstration).
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$jar = Join-Path $backend "target\backend-0.0.1-SNAPSHOT.jar"

if (-not (Test-Path $jar)) {
    Write-Host "Jar absent : compilation du back-end..." -ForegroundColor Cyan
    Push-Location $backend
    try {
        & .\mvnw.cmd -o -B -DskipTests package
    }
    finally {
        Pop-Location
    }
}

Write-Host "Démarrage de l'API sur http://localhost:8080/api" -ForegroundColor Green
& java -jar $jar --spring.profiles.active=dev
