#!/bin/sh
# Junta o pacote Linux do mach com o atalho e o instalador do Liz:
#   scripts/package-linux.sh <pacote-do-mach.tar.xz> <saida.tar.xz>
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IN="$1"; OUT="$2"
[ -f "$IN" ] && [ -n "$OUT" ] || { echo "uso: $0 <entrada.tar.xz> <saida.tar.xz>"; exit 1; }
W="$(mktemp -d)"
tar -xf "$IN" -C "$W"
D="$W/liz"
[ -x "$D/liz" ] || { echo "pacote inesperado: falta liz/liz"; exit 1; }
cp "$ROOT/packaging/linux/liz-gecko.desktop" "$ROOT/packaging/linux/install.sh" "$D/"
chmod +x "$D/install.sh"
tar -C "$W" -cJf "$OUT" liz
rm -rf "$W"
echo "pacote: $OUT"
