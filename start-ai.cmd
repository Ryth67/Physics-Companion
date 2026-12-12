@echo off
cd /d "%~dp0"
set "PYTHONPATH=%~dp0.tools\api"
echo http://127.0.0.1:8765
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8765
