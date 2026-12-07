#!/bin/bash
# Recompila a parte do Liz (marca, JS, CSS), gera o instalador pt-BR e publica em dist\
# para o atualizador automatico: liz-gecko-setup.exe + liz-gecko-versao.txt (escrito por ultimo).
set -e
G="$(cd "$(dirname "$0")/.." && pwd)"
bash /c/mozilla-source/repack.sh
powershell -NoProfile -ExecutionPolicy Bypass -File C:/mozilla-source/mb.ps1 -Cmd "cd /c/mozilla-source/firefox && ./mach build installers-pt-BR; echo EXIT=\$?" | tee /c/mozilla-source/inst.log | tail -3
grep -q "EXIT=0" /c/mozilla-source/inst.log || iconv -f utf-16 -t utf-8 /c/mozilla-source/inst.log | grep -q "EXIT=0"
VER=$(grep -o 'VERSION: "[0-9.]*"' $G/branding/liz/content/liz.js | grep -o '[0-9.]*')
cp /c/mozilla-source/firefox/obj-liz/dist/liz-*.pt-BR.win64.installer.exe "$G/dist/liz-gecko-setup.exe.tmp"
mv -f "$G/dist/liz-gecko-setup.exe.tmp" "$G/dist/liz-gecko-setup.exe"
printf '%s' "$VER" > "$G/dist/liz-gecko-versao.txt"
echo "Instalador $VER pronto em $G/dist"
