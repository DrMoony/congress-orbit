@echo off
chcp 65001 >nul
echo ========================================
echo   Congress Analysis - 개발 모드
echo ========================================
echo.
echo Backend: http://localhost:3001
echo Frontend: http://localhost:5173
echo.

start "Backend" cmd /c "cd /d "%~dp0backend" && node --watch server.js"
timeout /t 2 /nobreak >nul
cd /d "%~dp0frontend"
start http://localhost:5173
call npm run dev
