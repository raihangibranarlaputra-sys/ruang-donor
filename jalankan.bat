@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".env" (
  echo.
  echo File .env belum ada. Klik setup.bat dulu ^(cukup sekali^).
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\selfsigned" (
  call npm install
)
if not exist "node_modules\sharp" (
  echo Memasang pustaka pengolah gambar ^(sekali saja, perlu internet^)...
  call npm install
  if errorlevel 1 (
    echo Gagal memasang pustaka. Cek koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
)
echo Menyalakan BloodConnect... biarkan jendela ini tetap terbuka. Tekan Ctrl+C untuk berhenti.
echo.
call npm run dev:lan
pause
