@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call npm install --no-audit --no-fund
echo Mo trinh duyet tai http://localhost:8788
call npm run dev
pause
