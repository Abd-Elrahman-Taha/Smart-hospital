# Smart Hospital Knowledge Graph Explorer — One-Click Launcher
# Starts FastAPI backend (importing untouched Final.py) and React + Three.js frontend.

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host ""
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  SMART HOSPITAL MEDICAL CENTER · KNOWLEDGE GRAPH EXPLORER" -ForegroundColor Yellow
Write-Host "  FastAPI (untouched Final.py) + React + Three.js Observatory" -ForegroundColor Gray
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/2] Starting FastAPI Semantic Engine on http://127.0.0.1:8000 ..." -ForegroundColor Green
$backend = Start-Process -FilePath "python" `
    -ArgumentList "-m", "uvicorn", "backend.server:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $Root `
    -PassThru

Start-Sleep -Seconds 2

Write-Host "[2/2] Starting React + Three.js Observatory on http://localhost:5173 ..." -ForegroundColor Green
$frontend = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c", "npm run dev -- --port 5173" `
    -WorkingDirectory (Join-Path $Root "frontend") `
    -PassThru

Write-Host ""
Write-Host "  Frontend URL : http://localhost:5173" -ForegroundColor Yellow
Write-Host "  Backend API  : http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host "  Press Ctrl+C or close both windows when done." -ForegroundColor Gray
Write-Host ""
