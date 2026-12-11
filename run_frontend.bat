@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Frontend UI (Port 3000)

echo ========================================================
echo   AAPKA AAHAR -- FRONTEND COMMAND CENTER (Next.js)
echo   Predict the surplus. Rescue it in time.
echo ========================================================

cd /d "%~dp0frontend"

:: 1. Free Port 3000 if already in use by a stale process
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo [INFO] Releasing Port 3000 from previous process PID %%p
    taskkill /F /PID %%p /T >nul 2>&1
)

:: 2. Check for node
where node >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Node.js was not found in PATH!
    echo Please install Node.js 18+ from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: 3. Check for npm
where npm >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] npm was not found in PATH!
    echo.
    pause
    exit /b 1
)

echo [INFO] Node version:
node --version
echo [INFO] npm version:
call npm --version

:: 4. Check if node_modules exists
if not exist "node_modules\" (
    echo [INFO] First-time setup: Installing frontend dependencies...
    call npm install
    if !errorlevel! neq 0 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Starting Next.js frontend on http://localhost:3000 ...
call npm run dev

if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Next.js frontend stopped with exit code !errorlevel!.
)

pause
