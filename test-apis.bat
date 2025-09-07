@echo off
echo 🚀 AI Ant Swarm - API Keys Test
echo ================================

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python from https://python.org
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo ❌ .env file not found
    echo Please create .env file from .env-sample
    pause
    exit /b 1
)

REM Install dependencies if needed
echo 📦 Installing Python dependencies...
pip install -r requirements.txt

REM Run the test
echo.
echo 🧪 Running API tests...
python test_api_keys.py

echo.
pause
