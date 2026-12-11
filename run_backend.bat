@echo off
setlocal enabledelayedexpansion
title Aapka Aahar - Backend API (Port 8001)

set OMP_NUM_THREADS=1
set OPENBLAS_NUM_THREADS=1
set MKL_NUM_THREADS=1

echo ========================================================
echo   AAPKA AAHAR -- BACKEND CORE API (FastAPI)
echo   Predict the surplus. Rescue it in time.
echo ========================================================

cd /d "%~dp0"
set "PYTHONPATH=%~dp0"

:: 1. Free Port 8001 if already in use by a previous process
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":8001" ^| findstr "LISTENING"') do (
    echo [INFO] Releasing Port 8001 from previous process PID %%p
    taskkill /F /PID %%p /T >nul 2>&1
)

:: 2. Robust Python Detection
set "PYTHON_CMD="

:: Check py -3.12 specifically
py -3.12 -c "import sys" >nul 2>&1
if !errorlevel! equ 0 (
    set "PYTHON_CMD=py -3.12"
    goto :PYTHON_FOUND
)

:: Check py -3
py -3 -c "import sys" >nul 2>&1
if !errorlevel! equ 0 (
    set "PYTHON_CMD=py -3"
    goto :PYTHON_FOUND
)

:: Check direct user installation path for Python 3.12
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "import sys" >nul 2>&1
    if !errorlevel! equ 0 (
        set "PYTHON_CMD="%LOCALAPPDATA%\Programs\Python\Python312\python.exe""
        goto :PYTHON_FOUND
    )
)

:: Check generic py
py -c "import sys" >nul 2>&1
if !errorlevel! equ 0 (
    set "PYTHON_CMD=py"
    goto :PYTHON_FOUND
)

:: Check python in PATH (verifying it works and doesn't fail with corrupt Anaconda)
python -c "import sys" >nul 2>&1
if !errorlevel! equ 0 (
    set "PYTHON_CMD=python"
    goto :PYTHON_FOUND
)

:PYTHON_FOUND
if "%PYTHON_CMD%"=="" (
    echo [ERROR] No working Python installation found!
    echo Please install Python 3.10+ from https://www.python.org/
    echo Make sure to check "Add Python to PATH" during installation.
    echo.
    pause
    exit /b 1
)

echo [INFO] Using Python: %PYTHON_CMD%

:: 3. Verify uvicorn dependency
%PYTHON_CMD% -c "import uvicorn" >nul 2>&1
if !errorlevel! neq 0 (
    echo [INFO] Installing backend dependencies...
    %PYTHON_CMD% -m pip install -r backend\requirements.txt
    if !errorlevel! neq 0 (
        echo [ERROR] Failed to install backend dependencies.
        pause
        exit /b 1
    )
)

echo [INFO] Starting FastAPI on http://localhost:8001 ...
echo [INFO] API Documentation: http://localhost:8001/docs
echo.
%PYTHON_CMD% -m uvicorn backend.main:app --host 0.0.0.0 --port 8001 --reload

if !errorlevel! neq 0 (
    echo.
    echo [ERROR] FastAPI backend stopped with error code !errorlevel!.
)

pause

