@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo  VetSoft - Iniciando sistema
echo ============================================

docker start vetsoft-postgres >nul 2>&1

if not exist ".next" (
  echo No hay compilacion. Compilando por primera vez...
  call npm run build
)

start "VetSoft - NO CERRAR ESTA VENTANA" cmd /k "node node_modules\next\dist\bin\next start -p 3004"

timeout /t 3 >nul
start "" "http://localhost:3004"

endlocal
