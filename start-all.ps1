# CODEQUEST Startup Script (Windows PowerShell 5.1+ compatible, pure ASCII)

$ErrorActionPreference = "Stop"
$RootDir = $PSScriptRoot
if (-not $RootDir) { $RootDir = (Get-Location).Path }

function Test-PortListening {
    param([int]$Port)
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return ($null -ne $conn)
}

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "      CODEQUEST - 16-Bit Coding RPG      " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Sandbox Runner (Port 3001 - JS & Python)
if (Test-PortListening -Port 3001) {
    Write-Host "[OK] Sandbox Runner sudah berjalan di port 3001" -ForegroundColor Green
} else {
    $sandboxDir = Join-Path $RootDir "sandbox"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$sandboxDir'; node runner.js"
    Write-Host "[OK] Sandbox Runner dijalankan di port 3001" -ForegroundColor Green
}

# 2. Laravel Backend API (Port 8000 - bound to 0.0.0.0 for LAN/APK access)
if (Test-PortListening -Port 8000) {
    Write-Host "[OK] Laravel Backend sudah berjalan di port 8000" -ForegroundColor Green
} else {
    $backendDir = Join-Path $RootDir "backend"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendDir'; php artisan serve --host=0.0.0.0 --port=8000"
    Write-Host "[OK] Laravel Backend dijalankan di http://0.0.0.0:8000" -ForegroundColor Green
}

# 3. Vite Frontend (Port 5173)
if (Test-PortListening -Port 5173) {
    Write-Host "[OK] Frontend Vite sudah berjalan di port 5173" -ForegroundColor Green
} else {
    $frontendDir = Join-Path $RootDir "frontend"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendDir'; npm run dev"
    Write-Host "[OK] Frontend Vite dijalankan di port 5173" -ForegroundColor Green
}

$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -like '*Wi-Fi*' } |
    Select-Object -First 1 -ExpandProperty IPAddress)
if (-not $lanIp) {
    $lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -notlike '192.168.56.*' } |
        Select-Object -First 1 -ExpandProperty IPAddress)
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Green
Write-Host "   CODEQUEST Siap Dimainkan!             " -ForegroundColor Green
Write-Host "   PC / Laptop : http://localhost:5173   " -ForegroundColor Yellow
if ($lanIp) {
    Write-Host "   HP (1 Wi-Fi): http://${lanIp}:5173   " -ForegroundColor Yellow
}
Write-Host "=========================================" -ForegroundColor Green
