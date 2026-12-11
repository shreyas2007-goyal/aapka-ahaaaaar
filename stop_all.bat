@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Stop Services

echo ========================================================
echo   STOPPING AAPKA AAHAR PLATFORM SERVICES
echo ========================================================
echo.

echo [1/3] Stopping Docker containers (if running)...
docker compose down >nul 2>&1

echo [2/3] Releasing Port 8001 (FastAPI Backend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8001" ^| findstr "LISTENING"') do (
    echo Stopping process PID %%a on port 8001...
    taskkill /F /PID %%a /T >nul 2>&1
)

echo [3/3] Releasing Port 3000 (Next.js Frontend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo Stopping process PID %%a on port 3000...
    taskkill /F /PID %%a /T >nul 2>&1
)

echo.
echo All AAPKA AAHAR services stopped successfully.
pause
