@echo off
cd /d "%~dp0\backend"
echo Starting Backend Server...
echo.
python -m uvicorn main:app --reload --port 8000
pause
