@echo off
rem Opens the Nerdy key maker (a window on this computer only). Double-click this file.
rem It needs the "licences" folder next to the repository folder, with the locked key file
rem (nerdy-private-key.locked.json, given in person); see scripts\licence\README.md.
if not "%~1"=="run" (
  start "Nerdy key maker" /min cmd /c ""%~f0" run"
  exit /b
)
title Nerdy key maker
node "%~dp0keymaker.mjs"
if errorlevel 1 pause
