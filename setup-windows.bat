@echo off
echo ========================================
echo Special Wishes - Quick Setup (Windows)
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Node.js detected: 
node --version
echo.

echo [2/4] Installing dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo Dependencies installed successfully!
echo.

echo [3/4] Checking environment setup...
if not exist .env (
    echo Creating .env from template...
    copy .env.example .env
    echo.
    echo IMPORTANT: Please edit .env file and add your Supabase credentials!
    echo Press any key to continue after editing .env file...
    pause >nul
)
echo.

echo [4/4] Starting development server...
echo.
echo Your site will be available at: http://localhost:8080
echo Press Ctrl+C to stop the server
echo.
call npm run dev
