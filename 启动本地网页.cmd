@echo off
cd /d "%~dp0"
curl.exe -fsS --max-time 1 http://127.0.0.1:3002/ >nul 2>nul
if errorlevel 1 start "BioBalance local server" /min "C:\Python313\python.exe" -B serve.py --bind 127.0.0.1 --port 3002
for /L %%I in (1,1,10) do (
  curl.exe -fsS --max-time 1 http://127.0.0.1:3002/ >nul 2>nul
  if not errorlevel 1 goto ready
  timeout /t 1 /nobreak >nul
)
exit /b 1
:ready
start "" "http://127.0.0.1:3002/"
