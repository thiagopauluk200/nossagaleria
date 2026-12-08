@echo off
chcp 65001 >nul
title Nossa galeria - proteger o site
cd /d "%~dp0"
where node >nul 2>nul
if not %errorlevel%==0 (
  echo.
  echo   Nao encontrei o Node.js neste computador.
  echo   Instale em https://nodejs.org ^(versao LTS^) e rode este arquivo de novo.
  echo.
  pause
  exit /b 1
)
node proteger.mjs
echo.
pause
