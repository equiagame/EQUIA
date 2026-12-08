@echo off
title EQUIA - Ecos de Leyenda (servidor)
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo No se ha encontrado Python. Instalalo desde https://www.python.org/downloads/
  echo y marca la casilla "Add Python to PATH" durante la instalacion.
  pause
  exit /b
)
rem El juego se abre siempre en Microsoft Edge (ahi esta la partida guardada)
start "" /b cmd /c "timeout /t 2 >nul & start "" microsoft-edge:http://localhost:8080"
python server.py
pause
