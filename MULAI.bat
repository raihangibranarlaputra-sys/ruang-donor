@echo off
chcp 65001 >nul
title BloodConnect
cd /d "%~dp0"

rem ===== MULAI.bat: satu file untuk semuanya. Klik dua kali, selesai. =====
rem Pertama kali (belum ada .env): penyiapan otomatis lalu aplikasi menyala.
rem Berikutnya: langsung menyalakan aplikasi.

where node >nul 2>nul
if errorlevel 1 goto NONODE

if not exist ".env" goto SETUP
goto PUSTAKA

:SETUP
echo.
echo ============================================================
echo  PERTAMA KALI: penyiapan otomatis (pasang pustaka + database)
echo  Siapkan password user "postgres" milikmu.
echo ============================================================
echo.
node scripts\setup.mjs
if errorlevel 1 goto GAGAL
if not exist ".env" goto BATAL
goto PUSTAKA

:PUSTAKA
if not exist "node_modules\next" goto INSTALL
if not exist "node_modules\sharp" goto INSTALL
if not exist "node_modules\selfsigned" goto INSTALL
goto START

:INSTALL
echo.
echo Memasang pustaka (sekali saja, perlu internet, bisa beberapa menit)...
echo.
call npm install
if errorlevel 1 goto GAGAL
goto START

:START
node scripts\cekdb.mjs
if errorlevel 1 goto GAGALDB
echo.
echo ============================================================
echo  Menyalakan BloodConnect...
echo  Browser terbuka otomatis. Biarkan jendela ini tetap terbuka.
echo  Scan kamera di HP: buka alamat "https://..." yang tertulis di bawah.
echo  Tekan Ctrl+C untuk berhenti.
echo ============================================================
echo.
start "" /min cmd /c "timeout /t 12 /nobreak >nul & start http://localhost:3000"
call npm run dev:lan
echo.
pause
exit /b 0

:GAGALDB
echo.
echo Aplikasi belum dijalankan karena database PostgreSQL belum menyala (lihat petunjuk di atas).
echo Setelah PostgreSQL menyala, klik MULAI.bat lagi. Data kamu aman, tidak ada yang berubah.
echo.
pause
exit /b 1

:NONODE
echo.
echo Node.js belum terpasang. Pasang dulu dari https://nodejs.org (pilih versi LTS),
echo lalu klik MULAI.bat lagi.
echo.
pause
exit /b 1

:BATAL
echo.
echo Penyiapan dibatalkan, tidak ada yang diubah. Klik MULAI.bat lagi kalau mau mengulang.
echo.
pause
exit /b 1

:GAGAL
echo.
echo Terjadi masalah (lihat pesan di atas). Perbaiki, lalu klik MULAI.bat lagi.
echo Kalau bingung, foto/screenshot jendela ini dan kirim ke Claude.
echo.
pause
exit /b 1
