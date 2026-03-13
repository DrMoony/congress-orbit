@echo off
title Congress Analysis - Install
echo ========================================
echo   Congress Analysis - Installation
echo ========================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    echo Download: https://nodejs.org (LTS version)
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do echo [OK] Node.js %%i detected
for /f "tokens=*" %%i in ('npm --version') do echo [OK] npm %%i detected
echo.

echo [1/4] Installing backend packages...
cd /d "%~dp0backend"
if not exist package.json (
    echo [ERROR] backend/package.json not found!
    pause
    exit /b 1
)
call npm install 2>&1
if exist node_modules (
    echo [OK] Backend packages installed
) else (
    echo [ERROR] Backend install failed
    pause
    exit /b 1
)
echo.

echo [2/4] Installing frontend packages...
cd /d "%~dp0frontend"
if not exist package.json (
    echo [ERROR] frontend/package.json not found!
    pause
    exit /b 1
)
call npm install 2>&1
if exist node_modules (
    echo [OK] Frontend packages installed
) else (
    echo [ERROR] Frontend install failed
    pause
    exit /b 1
)
echo.

echo [3/4] Building frontend...
call npm run build 2>&1
if exist dist\index.html (
    echo [OK] Frontend build complete
) else (
    echo [ERROR] Frontend build failed
    pause
    exit /b 1
)
echo.

echo [4/4] Checking database...
cd /d "%~dp0backend"
if exist congress.db (
    echo [OK] Database already exists (scraped data). Skipping seed.
) else (
    echo [INFO] No DB found. Creating with seed data...
    if exist seed.js (
        call node seed.js 2>&1
    ) else (
        echo [WARN] No seed.js. Run: node import_scraped.js --fresh
    )
)
echo.

echo ========================================
echo   Installation Complete!
echo.
echo   Double-click start.bat to run.
echo ========================================
echo.
pause
