@echo off
setlocal
cd /d "%~dp0"
echo =======================================================
echo   ABDRD70 (Roland D-70 Super LA) - Build
echo =======================================================
call wasm\build_wasm.bat
if errorlevel 1 exit /b 1
call pnpm build
if errorlevel 1 exit /b 1
cmake -S dry -B build-dry
if errorlevel 1 exit /b 1
cmake --build build-dry --config Release --target ABDRD70_CLAP ABDRD70_VST3 ABDRD70_VST2 ABDRD70_Standalone ABDRD70_DrySmoke
if errorlevel 1 exit /b 1
build-dry\Release\ABDRD70_DrySmoke.exe
if errorlevel 1 exit /b 1
echo [OK] ABDRD70 Build Succeeded
exit /b 0
