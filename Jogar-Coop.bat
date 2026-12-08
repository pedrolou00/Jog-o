@echo off
setlocal
title Jogao - Cooperativo
cd /d "%~dp0"
set "JOGAO_NODE=node"
where node.exe >nul 2>&1
if errorlevel 1 set "JOGAO_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not "%JOGAO_NODE%"=="node" if not exist "%JOGAO_NODE%" goto no_node
set "JOGAO_OPEN=--open"
if /I "%~1"=="--no-open" set "JOGAO_OPEN="
"%JOGAO_NODE%" "%~dp0server.mjs" %JOGAO_OPEN%
if errorlevel 1 pause
exit /b

:no_node
echo O servidor cooperativo precisa do Node.js.
if /I "%~1"=="--offline-fallback" (
  start "" "%~dp0index.html"
  exit /b
)
pause
exit /b 1
