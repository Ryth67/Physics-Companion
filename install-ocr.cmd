@echo off
call "%~dp0start-ai.cmd" --ocr
if not errorlevel 1 pause
