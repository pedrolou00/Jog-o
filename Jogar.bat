@echo off
setlocal
set "GAME_EXE=%~dp0release\win-unpacked\Reino 8-Bit - Novas Terras.exe"
if exist "%GAME_EXE%" (
  start "" "%GAME_EXE%"
  exit /b 0
)
echo Compile o jogo com npm run desktop:dir antes de abrir.
pause
exit /b 1
