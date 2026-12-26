#!/bin/bash
# Gera dist/Instalar-Pauta-<versão>.exe. Uso: build.sh <electron-win32-x64.zip> <pasta com node_modules de resedit>
set -euo pipefail
cd "$(dirname "$0")"
VER=3.25.3
W=$(mktemp -d)
unzip -q "$1" -d "$W/app"
mkdir -p "$W/app/resources/app"
cp main.js preload.js atualizador.js icon.png "$W/app/resources/app/"
# no GitHub Actions a página dos apps ainda não existe: monta a partir do código
[ -f ../dist/app.html ] || python3 ../build.py
cp ../dist/app.html "$W/app/resources/app/index.html"
echo "{\"name\":\"Pauta\",\"productName\":\"Pauta\",\"version\":\"$VER\",\"main\":\"main.js\"}" > "$W/app/resources/app/package.json"
mkdir "$W/locales"
mv "$W/app/locales/pt-BR.pak" "$W/app/locales/en-US.pak" "$W/locales/"
mv "$W/app/locales" "$W/unused-locales"
mv "$W/locales" "$W/app/locales"
mv "$W/app/resources/default_app.asar" "$W/"
mv "$W/app/electron.exe" "$W/electron.exe"
NODE_PATH="$2/node_modules" node seticon.cjs "$W/electron.exe" "$W/app/Pauta.exe" icon.ico "$VER"
makensis -V2 -DSRC="$W/app" -DOUT="$(realpath ../dist)/Instalar-Pauta-$VER.exe" -DICO="$(realpath icon.ico)" -DVER="$VER" pauta.nsi
ls -la ../dist
