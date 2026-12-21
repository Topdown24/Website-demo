@echo off
cd /d "%~dp0"
echo Starting the preview server. Leave this window open while you look at the site.
start "" http://localhost:8000/index.html
py -m http.server 8000
