@echo off
rem Opens the licence practice setup: the key maker, a local activation server and the app, on TEST keys only.
rem Keep this window open: type its commands here (off, on, app B, keymaker, quit).
title Nerdy licence practice (TEST KEYS)
cd /d "%~dp0..\.."
call npm run licence:sandbox
pause
