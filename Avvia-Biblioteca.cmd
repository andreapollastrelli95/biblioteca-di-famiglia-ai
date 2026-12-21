@echo off
cd /d "%~dp0"
if not exist ".env.local" (
 echo Configura i profili come indicato in SETUP.md.
 pause
 exit /b 1
)
if not exist ".next\BUILD_ID" (
 call npm.cmd run build
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
echo Apri http://127.0.0.1:39455 nel browser. Per fermare il server premi Ctrl+C.
node node_modules\next\dist\bin\next start --hostname 127.0.0.1 --port 39455
pause
