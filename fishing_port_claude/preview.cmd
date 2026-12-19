@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "fishing-port-server" /min node "tools\serve.mjs"
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:8787/index.html"
echo Preview server started: http://127.0.0.1:8787/index.html
echo (close the minimized "fishing-port-server" window to stop the server)
pause
