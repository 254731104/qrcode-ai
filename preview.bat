@echo off
rem Double-click to preview the site on http://127.0.0.1:8765/
rem Do NOT open site\index.html directly - root-absolute links need an HTTP origin.
cd /d "%~dp0"
python _kit\preview.py --port 8765
pause
