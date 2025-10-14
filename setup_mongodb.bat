@echo off
echo ========================================
echo MongoDB Setup for AI Asset Generator
echo ========================================
echo.

cd backend

echo Installing Python dependencies...
pip install motor pymongo python-dotenv
echo.

echo ========================================
echo Setup complete!
echo ========================================
echo.
echo Next steps:
echo 1. Make sure MongoDB is installed and running
echo 2. Run migration: python migrate_to_mongodb.py
echo 3. Start backend: uvicorn main:app --reload
echo.
pause
