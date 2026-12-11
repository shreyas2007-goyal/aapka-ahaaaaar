@echo off
title Aapka Aahar - Docker Stopper
echo Stopping Aapka Aahar Docker containers...
cd /d "%~dp0"
docker compose down
echo.
echo Containers stopped successfully.
pause
