@echo off
chcp 65001 >nul
title Rular shaiqasy - server
pushd "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [QATE] Node.js ornatylmagan. https://nodejs.org saitynan LTS nuskasyn ornatyp, qaita ash.
  pause
  exit /b 1
)

if not exist "node_modules\tiktok-live-connector" (
  echo Kitaphanalar ornatyluda, 1-2 minut kut...
  call npm install
  if errorlevel 1 (
    echo [QATE] npm install satsiz. Internetti tekser.
    pause
    exit /b 1
  )
)

rem Server iske qosylgannan keiin admin panel ozi ashylady
start "" /min cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000/admin.html"

echo.
echo  Server qosylyp jatyr. BUL TEREZENI JABMA - jabsan server oshedi.
echo.
node server.js

echo.
echo Server toqtady. Jogarydagy jazudy Claude-ga jiber.
pause
