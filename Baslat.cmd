@echo off
cd /d "%~dp0"
set "PATH=%ProgramFiles%\nodejs;%PATH%"
start "KampusBul API" node local-api.mjs db.json --port 3001
node node_modules/vite/bin/vite.js --port 5173 --strictPort --open
pause
