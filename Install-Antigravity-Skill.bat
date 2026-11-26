@echo off
setlocal
cd /d "%~dp0"
title Install MCBuild Skill for Antigravity

echo Installing /mcbuild skill into Antigravity (%USERPROFILE%\.gemini\config\skills\mcbuild)...
if not exist "%~dp0node_modules" (
  echo Installing npm dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed. Make sure Node.js 20+ is installed.
    pause
    exit /b 1
  )
)

call npm run install:skill
if errorlevel 1 (
  echo Skill installation failed.
  pause
  exit /b 1
)

echo.
echo Done! Start a new Antigravity chat and type /mcbuild (or ask for any Minecraft build).
pause
