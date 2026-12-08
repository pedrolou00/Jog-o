@echo off
title Jogao - Cooperativo
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Instale o Node.js para iniciar o servidor cooperativo.
  pause
  exit /b 1
)
if not defined PORT set PORT=8080
start "" /B powershell -NoProfile -Command "$url = 'http://localhost:' + $env:PORT; for ($i = 0; $i -lt 20; $i++) { try { $null = Invoke-WebRequest -UseBasicParsing -Uri $url -Method Head -TimeoutSec 1; Start-Process $url; exit } catch { Start-Sleep -Milliseconds 250 } }"
node server.mjs
pause
