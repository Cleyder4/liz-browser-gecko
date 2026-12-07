#!/bin/sh
# Instala o Liz Browser Gecko para o seu usuario (sem sudo) e cria o atalho no menu de aplicativos.
#   ./install.sh            instala em ~/.local/share/liz-gecko
#   ./install.sh --remove   remove o programa (o perfil com seus dados nao e apagado)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="${LIZ_DIR:-$HOME/.local/share/liz-gecko}"
APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
BIN="$HOME/.local/bin"
if [ "$1" = "--remove" ]; then
  rm -rf "$DEST" "$APPS/liz-gecko.desktop" "$BIN/liz-gecko"
  echo "Liz removido. O perfil com seus dados nao foi apagado."
  exit 0
fi
mkdir -p "$DEST" "$APPS" "$BIN"
if [ "$HERE" != "$DEST" ]; then
  cp -a "$HERE"/. "$DEST"/
fi
sed "s|@LIZ_DIR@|$DEST|g" "$HERE/liz-gecko.desktop" > "$APPS/liz-gecko.desktop"
chmod +x "$APPS/liz-gecko.desktop"
ln -sf "$DEST/liz" "$BIN/liz-gecko"
command -v update-desktop-database >/dev/null && update-desktop-database "$APPS" >/dev/null 2>&1 || true
echo "Liz instalado em $DEST. Abra pelo menu de aplicativos ou com: liz-gecko"
