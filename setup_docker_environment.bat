@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Docker + WSL2 Auto-Setup

echo ========================================================
echo   AAPKA AAHAR -- DOCKER + WSL2 AUTO-SETUP
echo   Predict the surplus. Rescue it in time.
echo ========================================================
echo.

:: -------------------------------------------------------
:: STEP 0: Elevate to Administrator if not already
:: -------------------------------------------------------
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Administrator privileges are required.
    echo        Requesting elevation...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: -------------------------------------------------------
:: STEP 1: Check if WSL is installed
:: -------------------------------------------------------
echo [1/5] Checking WSL2 installation status...
wsl --status >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] WSL2 is NOT installed. Installing now...
    echo.

    echo [1a] Enabling Windows Subsystem for Linux feature...
    dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
    echo.

    echo [1b] Enabling Virtual Machine Platform feature...
    dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
    echo.

    echo [1c] Installing WSL kernel update via wsl --install...
    wsl.exe --install --no-distribution
    echo.

    echo ========================================================
    echo   WSL2 FEATURES HAVE BEEN ENABLED!
    echo.
    echo   A SYSTEM REBOOT IS REQUIRED to complete WSL2 setup.
    echo.
    echo   After rebooting, please double-click this script
    echo   again to finish the Docker setup.
    echo ========================================================
    echo.
    set /p "REBOOT_NOW=Reboot now? (Y/N): "
    if /i "!REBOOT_NOW!"=="Y" (
        shutdown /r /t 10 /c "Rebooting to complete WSL2 installation for Aapka Aahar Docker setup."
    ) else (
        echo [INFO] Please reboot manually, then run this script again.
    )
    pause
    exit /b 0
) else (
    echo [OK] WSL2 is already installed.
)

:: -------------------------------------------------------
:: STEP 2: Set WSL default version to 2
:: -------------------------------------------------------
echo.
echo [2/5] Setting WSL default version to 2...
wsl --set-default-version 2 >nul 2>&1
echo [OK] WSL default version set to 2.

:: -------------------------------------------------------
:: STEP 3: Verify Docker Desktop is installed
:: -------------------------------------------------------
echo.
echo [3/5] Checking Docker Desktop...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker CLI not found in PATH.
    echo         Please install Docker Desktop from:
    echo         https://www.docker.com/products/docker-desktop/
    echo.
    echo         After installing, run this script again.
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('docker --version 2^>nul') do echo [OK] %%v

:: -------------------------------------------------------
:: STEP 4: Start Docker Desktop and wait for daemon
:: -------------------------------------------------------
echo.
echo [4/5] Starting Docker Desktop daemon...

:: Check if daemon is already running
docker info >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Docker daemon is already running.
    goto BUILD
)

:: Try to start Docker Desktop
set "DOCKER_EXE="
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
    set "DOCKER_EXE=%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
)
if not defined DOCKER_EXE (
    if exist "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe" (
        set "DOCKER_EXE=%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
    )
)
if not defined DOCKER_EXE (
    echo [ERROR] Cannot locate Docker Desktop.exe. Please start Docker Desktop manually.
    pause
    exit /b 1
)

echo Starting "%DOCKER_EXE%"...
start "" "%DOCKER_EXE%"

echo Waiting for Docker daemon to become ready...
set /a attempts=0
:WAIT_DOCKER
timeout /t 5 /nobreak >nul
docker info >nul 2>&1
if %errorlevel% neq 0 (
    set /a attempts+=1
    echo   Still waiting... attempt !attempts! of 36  (max 3 minutes)
    if !attempts! lss 36 goto WAIT_DOCKER
    echo.
    echo [ERROR] Docker daemon did not start within 3 minutes.
    echo         Please ensure Docker Desktop is running and re-run this script.
    pause
    exit /b 1
)
echo [OK] Docker daemon is ready!

:: -------------------------------------------------------
:: STEP 5: Stop running servers, build and launch containers
:: -------------------------------------------------------
:BUILD
echo.
echo [5/5] Building and launching Aapka Aahar containers...
echo.

:: Kill any local servers occupying ports 8001 and 3000
for /f "tokens=5" %%p in ('netstat -aon ^| findstr :8001 ^| findstr LISTENING 2^>nul') do (
    taskkill /F /PID %%p >nul 2>&1
    echo [INFO] Freed port 8001 - killed PID %%p
)
for /f "tokens=5" %%p in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING 2^>nul') do (
    taskkill /F /PID %%p >nul 2>&1
    echo [INFO] Freed port 3000 - killed PID %%p
)

:: Build and start containers in detached mode
cd /d "%~dp0"
docker compose down --remove-orphans 2>nul
docker compose up --build -d

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Docker compose build/start failed!
    echo         Check the error messages above.
    echo.
    echo Common fixes:
    echo   1. Make sure Docker Desktop is using the WSL2 backend
    echo      (Settings ^> General ^> Use the WSL 2 based engine)
    echo   2. Make sure ports 8001 and 3000 are not occupied
    echo   3. Try: docker compose down --volumes ^&^& docker compose up --build -d
    pause
    exit /b 1
)

:: -------------------------------------------------------
:: SUCCESS!
:: -------------------------------------------------------
echo.
echo ========================================================
echo   AAPKA AAHAR IS RUNNING IN DOCKER!
echo ========================================================
echo.
echo   Frontend App:     http://localhost:3000
echo   Backend Core API: http://localhost:8001
echo   API Docs:         http://localhost:8001/docs
echo.
echo   Useful commands:
echo     docker compose logs -f          View live logs
echo     docker compose ps               Check container status
echo     docker compose down              Stop all containers
echo     docker compose up --build -d     Rebuild and restart
echo.
echo ========================================================
echo.

:: Wait a few seconds for the containers to warm up, then open browser
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:3000

echo.
echo Setup complete! Press any key to close this window.
pause
