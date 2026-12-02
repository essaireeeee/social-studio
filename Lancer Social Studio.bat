@echo off
setlocal
chcp 65001 >nul
title HEXAGONE Social Studio
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installez la version LTS depuis https://nodejs.org puis relancez ce fichier.
  pause
  exit /b 1
)

if not exist "package.json" (
  echo Ce fichier doit rester dans le dossier de l'application, à côté de package.json.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Première installation : téléchargement des dépendances, quelques minutes...
  call npm install
  if errorlevel 1 goto erreur
)

if not exist ".env.local" copy ".env.example" ".env.local" >nul

if not exist ".next\BUILD_ID" (
  echo Construction de l'application, une à deux minutes...
  call npm run build
  if errorlevel 1 goto erreur
)

echo.
echo Social Studio démarre sur http://localhost:3000
echo Laissez cette fenêtre ouverte : la fermer arrête l'application.
echo.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 5; Start-Process 'http://localhost:3000'"
call npm run start
goto fin

:erreur
echo.
echo Une erreur est survenue. Faites une capture de cette fenêtre et envoyez-la.
pause

:fin
endlocal
