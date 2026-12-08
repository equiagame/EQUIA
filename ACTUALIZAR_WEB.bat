@echo off
rem EQUIA - prepara la version web antes de subirla a GitHub:
rem junta los sprites en paquetes (sprites\paquetes) para que la web cargue rapido.
cd /d "%~dp0"
echo Empaquetando los sprites para la web (tarda 1 o 2 minutos)...
python herramientas\empaquetar_sprites.py
echo.
echo Listo. Ahora abre GitHub Desktop, escribe un resumen, pulsa "Commit to main" y luego "Push origin".
pause
