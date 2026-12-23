@echo off
setlocal DisableDelayedExpansion
node "%~dp0..\tools\scripts\activate_skills.cjs" %*
exit /b %errorlevel%
