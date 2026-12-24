@echo off
title AI.duino Local Setup
if not exist "%~dp0setup\setup.ps1" (
  echo.
  echo  Unpack the whole zip first: right click it, "Extract All". Then start Setup.bat again.
  echo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\setup.ps1"
if errorlevel 1 pause
