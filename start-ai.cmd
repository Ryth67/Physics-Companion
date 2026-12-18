@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PYTHONUTF8=1"
set "PYTHONPATH="
set "PYTHONHOME="
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -I -X utf8 launcher.py %*
  goto result
)
py -3.14 -V >nul 2>&1
if not errorlevel 1 (
  py -3.14 -I -X utf8 launcher.py %*
  goto result
)
python -V >nul 2>&1
if errorlevel 1 (
  echo Install Python 3.14 x64 from python.org or use Physics-Companion.html.
  pause
  exit /b 1
)
python -I -X utf8 launcher.py %*
:result
if not errorlevel 1 exit /b 0
echo See docs\INSTALLATION.md for troubleshooting.
pause
exit /b 1
