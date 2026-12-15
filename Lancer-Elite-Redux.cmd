@echo off
setlocal
cd /d "%~dp0"
node serve-production.mjs --elite
if errorlevel 1 pause
