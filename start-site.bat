@echo off
title Open Peak on this computer
cd /d "%~dp0web"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules\vite (
  echo Installing what the site needs. This happens once.
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo.
echo The site opens in your browser. Close this window to stop it.
call npm run dev -- --host localhost --port 5173 --open
pause
