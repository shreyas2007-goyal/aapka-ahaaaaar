@echo off
setlocal enabledelayedexpansion
title Aapka Aahar — Local Home Assistant & Mosquitto Demo Launcher

echo ========================================================
echo   AAPKA AAHAR — LOCAL IOT DEMO LAUNCHER
echo   Wokwi ESP32 + Mosquitto + Home Assistant
echo ========================================================
echo.

cd /d "%~dp0\.."

echo [1/3] Validating Docker Compose configuration...
docker compose config >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Compose validation failed or Docker is not running.
    echo Please ensure Docker Desktop is running and WSL 2 is installed.
    pause
    exit /b 1
)
echo Compose configuration is VALID.

echo.
echo [2/3] Starting Mosquitto and Home Assistant containers...
docker compose up -d

if %errorlevel% neq 0 (
    echo [ERROR] Failed to start Docker containers.
    pause
    exit /b 1
)

echo.
echo [3/3] Demo Stack is RUNNING!
echo   Home Assistant URL: http://localhost:8123
echo   MQTT Broker Host:   localhost (or LAN IP)
echo   MQTT Port:          1883
echo   WebSocket Port:     9001
echo.
echo Opening Home Assistant in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:8123

echo.
echo To run the automated SAFE -> WARN -> CRITICAL demo:
echo   py -3.12 scripts\demo-states.py
echo.
pause
