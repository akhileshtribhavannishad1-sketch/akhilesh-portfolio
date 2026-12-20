@echo off
title AKHILESH // DEV - Local Portfolio Server (Cartesia Daniel TTS)
cd /d "%~dp0"
echo Starting local server with secure Cartesia Daniel voice proxy...
start "" "http://localhost:3000"
node server.js
pause
