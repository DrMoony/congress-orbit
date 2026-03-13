@echo off
title Congress Analysis Server
echo ========================================
echo   Congress Analysis - Starting Server
echo ========================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    echo Please install LTS from https://nodejs.org
    echo.
    pause
    exit /b 1
)

cd /d "%~dp0backend"

:: Check node_modules
if not exist node_modules (
    echo [INFO] Installing packages...
    call npm install 2>&1
    if errorlevel 1 (
        echo [ERROR] Package install failed!
        pause
        exit /b 1
    )
    echo [OK] Packages installed
    echo.
)

:: Check DB - skip seed if congress.db exists (real scraped data)
if not exist congress.db (
    echo [INFO] No DB found. Running seed...
    if exist seed.js (
        call node seed.js 2>&1
    ) else (
        echo [WARN] No seed.js found. DB will be empty.
        echo [WARN] Run: node import_scraped.js --fresh
    )
    echo.
)

:: Check frontend dist
if not exist "..\frontend\dist\index.html" (
    echo [INFO] Building frontend...
    cd /d "%~dp0frontend"
    if not exist node_modules (
        call npm install 2>&1
    )
    call npm run build 2>&1
    if errorlevel 1 (
        echo [ERROR] Frontend build failed!
        pause
        exit /b 1
    )
    echo [OK] Frontend built
    echo.
    cd /d "%~dp0backend"
)

echo Starting server... (http://localhost:3001)
echo Close this window or press Ctrl+C to stop.
echo.

:: Open browser after 2 seconds
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3001"

node server.js
if errorlevel 1 (
    echo.
    echo [ERROR] Server error! Check the message above.
    echo.
    pause
)
