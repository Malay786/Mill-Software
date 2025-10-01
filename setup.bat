@echo off
echo 🚀 Setting up Mill Software Frontend Application...

REM Check if Node.js is installed
echo Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo.
    echo Please install Node.js first:
    echo 1. Go to https://nodejs.org/
    echo 2. Download the LTS version for Windows
    echo 3. Run the installer and follow the instructions
    echo 4. Restart your command prompt after installation
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js is installed
node --version

REM Check if npm is available
echo Checking npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not available!
    echo Please reinstall Node.js
    pause
    exit /b 1
)

echo ✅ npm is available
npm --version

REM Install dependencies
echo.
echo 📦 Installing project dependencies...
echo This may take a few minutes...
echo.

npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    echo Please check your internet connection and try again
    pause
    exit /b 1
)

echo.
echo ✅ Dependencies installed successfully!
echo.
echo 🎉 Setup completed!
echo.
echo To start the development server, run: start-dev.bat
echo To stop the development server, run: stop-dev.bat
echo.
echo The application will be available at: http://localhost:8080
echo.
pause

