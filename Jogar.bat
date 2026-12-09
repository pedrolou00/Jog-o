@echo off
setlocal
set "GAME_EXE=%~dp0release\win-unpacked\Reino 8-Bit - Novas Terras.exe"

if exist "%GAME_EXE%" (
  start "" "%GAME_EXE%"
  exit /b 0
)

echo O aplicativo desktop ainda nao foi compilado nesta pasta.
echo Abra um terminal aqui e execute: npm run desktop:dir
pause
