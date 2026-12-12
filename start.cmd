@echo off
cd /d "%~dp0frontend"
set "PATH=%~dp0.tools\node-v22.16.0-win-x64;%PATH%"
call npm.cmd run dev -- --open
