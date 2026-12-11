@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Docker Orchestrator

echo ========================================================
echo   AAPKA AAHAR -- 1-CLICK DOCKER DEPLOYMENT
echo   Predict the surplus. Rescue it in time.
echo ========================================================

cd /d "%~dp0"

where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not installed or not in PATH!
    echo Please install Docker Desktop from https://www.docker.com/
    echo Or run "start_all.bat" to start locally without Docker.
    pause
    exit /b 1
)

docker info >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Docker daemon is not running!
    echo.
    echo Docker Desktop must be running to use this launcher.
    echo However, you can run Aapka Aahar LOCALLY without Docker!
    echo.
    set /p "RUN_LOCAL=Would you like to run locally via start_all.bat right now? (Y/n): "
    if /i "!RUN_LOCAL!"=="n" (
        exit /b 1
    )
    call "%~dp0start_all.bat"
    exit /b 0
)

echo Building and starting containers in background...
docker compose up --build -d

if %errorlevel% neq 0 (
    echo [ERROR] Docker compose failed to start.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   AAPKA AAHAR IS RUNNING IN DOCKER!
echo   Frontend: http://localhost:3000
echo   Backend Core API: http://localhost:8001
echo   Swagger Docs: http://localhost:8001/docs
echo ========================================================
echo.
echo Opening browser in 3 seconds...
timeout /t 3 /nobreak >nul
start http://localhost:3000

echo To stop containers anytime, run docker-stop.bat
pause
