@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Unified Launcher

echo ========================================================
echo   STARTING AAPKA AAHAR ORCHESTRATION PLATFORM
echo   Predict the surplus. Rescue it in time.
echo ========================================================

cd /d "%~dp0"

:: 1. Releasing existing ports to prevent EADDRINUSE conflicts
echo [1/3] Clearing stale processes on ports 8001 and 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8001" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a /T >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a /T >nul 2>&1
)

echo.
echo [2/3] Launching FastAPI Backend (Port 8001)...
start "Aapka Aahar Backend" cmd /k "cd /d \"%~dp0\" && call run_backend.bat"

echo.
echo [3/3] Launching Next.js Frontend (Port 3000)...
start "Aapka Aahar Frontend" cmd /k "cd /d \"%~dp0\" && call run_frontend.bat"

echo.
echo ========================================================
echo   SERVICES LAUNCHED IN SEPARATE COMMAND WINDOWS
echo   - Frontend:             http://localhost:3000
echo   - Backend Core API:     http://localhost:8001
echo   - OpenAPI Docs:         http://localhost:8001/docs
echo ========================================================
echo.
echo Waiting 6 seconds for servers to initialize before opening browser...
timeout /t 6 /nobreak >nul
start http://localhost:3000

echo.
echo Both terminal windows will remain open to display live logs.
echo To stop all services at once, run: stop_all.bat
echo.
pause
