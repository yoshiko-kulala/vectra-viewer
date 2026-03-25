@echo off
setlocal
cd /d "%~dp0"

echo [vectra-viewer] startup script for Windows 11

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed.
  echo         Install Node.js 22 LTS from https://nodejs.org/ and run again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm command is not available.
  echo         Reinstall Node.js 22 LTS and run again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Installing dependencies first time only...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

set PORT=5173
echo [INFO] Opening browser at http://localhost:%PORT%
start "" "http://localhost:%PORT%"

echo [INFO] Starting dev server...
call npm run dev -- --host 0.0.0.0 --port %PORT%

if errorlevel 1 (
  echo [ERROR] Failed to start dev server.
  pause
  exit /b 1
)
