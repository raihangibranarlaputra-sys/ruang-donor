@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js belum terpasang. Pasang dulu dari https://nodejs.org ^(versi LTS^), lalu klik setup.bat lagi.
  echo.
  pause
  exit /b 1
)
node scripts\setup.mjs
echo.
pause
