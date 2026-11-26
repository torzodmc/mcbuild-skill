@echo off
setlocal
cd /d "%~dp0"
title MCBuild 3D Studio

if not exist "%~dp0scripts\mcbuild.mjs" goto :bootstrap
if not exist "%~dp0dist\index.html" goto :bootstrap
goto :launch

:bootstrap
echo First-time setup: installing dependencies and building MCBuild 3D Studio...
if not exist "%~dp0node_modules" (
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies. Make sure Node.js 20+ and npm are installed.
    pause
    exit /b 1
  )
)
call npm run build:skill
if errorlevel 1 (
  echo Failed to build MCBuild 3D Studio.
  pause
  exit /b 1
)

:launch
node "%~dp0scripts\mcbuild.mjs" view %*
if errorlevel 1 pause
