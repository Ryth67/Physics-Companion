@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where py >nul 2>&1
if errorlevel 1 (
  python -I scripts\preview.py
) else (
  py -3 -I scripts\preview.py
)
if errorlevel 1 pause
