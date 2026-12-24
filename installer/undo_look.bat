@echo off
title AI.duino Local: bring back the look of Arduino IDE
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install_windows.ps1" -UndoLook
echo.
pause
