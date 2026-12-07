#!/bin/bash
# Compila o Liz e gera o instalador em portugues. Rode no shell do MozillaBuild:
#   bash /c/mozilla-source/liz-gecko/scripts/compilar.sh
# A primeira vez demora horas; as seguintes so recompilam o que mudou.
set -euo pipefail
LIZ="$(cd "$(dirname "$0")/.." && pwd)"
SRC=/c/mozilla-source/firefox
cd "$SRC"

echo "== 1/3 Compilando (mach build)"
./mach build
echo "== 2/3 Empacotando (mach package)"
./mach package
echo "== 3/3 Instalador em pt-BR"
./mach build merge-pt-BR
./mach build installers-pt-BR

mkdir -p "$LIZ/dist"
cp obj-liz/dist/install/sea/*pt-BR*.installer.exe "$LIZ/dist/" 2>/dev/null || true
ls -la "$LIZ/dist"
echo "Instalador do Liz em: $LIZ/dist"
