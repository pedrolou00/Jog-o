@echo off
setlocal
cd /d "%~dp0"
set "GAME_EXE=%~dp0release\win-unpacked\Reino 8-Bit - Novas Terras.exe"

if exist "%GAME_EXE%" (
  start "" "%GAME_EXE%"
  exit /b 0
)

where npm >nul 2>nul
if errorlevel 1 goto missingNode

if not exist "node_modules\electron\dist\electron.exe" (
  echo Preparando o jogo pela primeira vez. Isso pode levar alguns minutos...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto setupFailed
)

call npm run desktop:dev
exit /b %errorlevel%

:missingNode
echo O jogo precisa do Node.js instalado para iniciar a partir do codigo-fonte.
echo Instale o Node.js LTS e abra este arquivo novamente.
pause
exit /b 1

:setupFailed
echo Nao foi possivel preparar as dependencias. Verifique sua conexao e tente novamente.
pause
exit /b 1
