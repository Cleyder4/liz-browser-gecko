#!/bin/bash
# Prepara o codigo do Firefox para virar o Liz. Rode no shell do MozillaBuild:
#   bash /c/mozilla-source/liz-gecko/scripts/preparar.sh
set -euo pipefail
LIZ="$(cd "$(dirname "$0")/.." && pwd)"
SRC=/c/mozilla-source/firefox
L10N=/c/mozilla-source/l10n

echo "== 1/4 Marca do Liz"
rm -rf "$SRC/browser/branding/liz"
cp -r "$LIZ/branding/liz" "$SRC/browser/branding/liz"

echo "== 2/4 Patches"
cd "$SRC"
for p in "$LIZ"/patches/*.patch; do
  if git apply --reverse --check "$p" 2>/dev/null; then
    echo "   ja aplicado: $(basename "$p")"
  else
    git apply "$p" && echo "   aplicado: $(basename "$p")"
  fi
done

echo "== 3/4 mozconfig"
cp "$LIZ/mozconfig" "$SRC/mozconfig"

echo "== 4/4 Traducao pt-BR"
if [ ! -d "$L10N/.git" ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/mozilla-l10n/firefox-l10n "$L10N"
  git -C "$L10N" sparse-checkout set pt-BR
else
  git -C "$L10N" pull --depth 1 || true
fi
echo "Pronto. Agora rode scripts/compilar.sh"
