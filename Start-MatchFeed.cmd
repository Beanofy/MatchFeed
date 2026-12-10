@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 or newer to run MatchFeed. & pause & exit /b 1)
set "MATCHFEED_OPEN=1"
node build.mjs || exit /b 1
node local.mjs
pause
