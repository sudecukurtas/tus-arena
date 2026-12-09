@echo off
title TUS ARENA
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

echo ====================================================
echo             TUS ARENA BASLATILIYOR...
echo ====================================================

:: Sunucunun acik olup olmadigini kontrol et
netstat -ano | findstr :8081 >nul
if %errorlevel% neq 0 (
    echo Sunucu baslatiliyor, lutfen 3 saniye bekleyin...
    start /min "" cmd /c "npx.cmd expo start --web"
    timeout /t 3 /nobreak >nul
)

:: Chrome veya Edge ile tam uygulama penceresi seklinde ac
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app="http://localhost:8081" --window-size=430,860
) else if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="http://localhost:8081" --window-size=430,860
) else (
    start "" "http://localhost:8081"
)
exit
