#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Baixa o codigo do Firefox (versao em FIREFOX_VERSION) e a traducao pt-BR (revisao em L10N_REVISION).

    python3 scripts/fetch-source.py --dest ../build

Resultado: <dest>/firefox (codigo) e <dest>/l10n/pt-BR (traducao).
O arquivo do codigo e conferido com o SHA256SUMS publicado pela Mozilla.
"""
import argparse
import hashlib
import os
import shutil
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVE = "https://archive.mozilla.org/pub/firefox/releases/{v}/"
L10N_REPO = "https://github.com/mozilla-l10n/firefox-l10n"


def run(*cmd, cwd=None):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=cwd, check=True)


def download(url, path):
    print(f"baixando {url}", flush=True)
    req = urllib.request.Request(url, headers={"User-Agent": "liz-gecko-build"})
    with urllib.request.urlopen(req) as r, open(path + ".part", "wb") as f:
        shutil.copyfileobj(r, f, 1 << 20)
    os.replace(path + ".part", path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dest", required=True, help="pasta onde ficam firefox/ e l10n/")
    ap.add_argument("--version", default=open(os.path.join(ROOT, "FIREFOX_VERSION")).read().strip())
    ap.add_argument("--l10n-rev", default=open(os.path.join(ROOT, "L10N_REVISION")).read().strip())
    ap.add_argument("--git-init", action="store_true", help="transforma o codigo num repositorio git (o empacotamento no Windows pede)")
    ap.add_argument("--keep-archive", action="store_true")
    ap.add_argument("--locales", default="pt-BR", help="idiomas do firefox-l10n a baixar, separados por espaco")
    a = ap.parse_args()

    dest = os.path.abspath(a.dest)
    os.makedirs(dest, exist_ok=True)
    src = os.path.join(dest, "firefox")
    name = f"firefox-{a.version}.source.tar.xz"
    base = ARCHIVE.format(v=a.version)

    if os.path.isfile(os.path.join(src, "mach")):
        print(f"codigo ja existe em {src}")
    else:
        tar = os.path.join(dest, name)
        if not os.path.exists(tar):
            download(base + "source/" + name, tar)
        sums = urllib.request.urlopen(urllib.request.Request(base + "SHA256SUMS", headers={"User-Agent": "liz-gecko-build"})).read().decode()
        want = next((l.split()[0] for l in sums.splitlines() if l.endswith("source/" + name)), None)
        h = hashlib.sha256()
        with open(tar, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        if not want or h.hexdigest() != want:
            sys.exit(f"ERRO: SHA256 do codigo nao confere ({h.hexdigest()} != {want})")
        print("SHA256 ok")
        tmp = os.path.join(dest, "firefox.extract")
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(tmp)
        run("tar", "-xf", tar, "-C", tmp)
        top = [d for d in os.listdir(tmp) if os.path.isdir(os.path.join(tmp, d))]
        if len(top) != 1:
            sys.exit(f"ERRO: formato inesperado do arquivo: {top}")
        os.replace(os.path.join(tmp, top[0]), src)
        shutil.rmtree(tmp, ignore_errors=True)
        if not a.keep_archive:
            os.remove(tar)

    if a.git_init and not os.path.isdir(os.path.join(src, ".git")):
        run("git", "init", "-q", cwd=src)
        run("git", "-c", "core.autocrlf=false", "add", "-A", cwd=src)
        run("git", "-c", "user.name=liz-build", "-c", "user.email=liz-build@localhost", "commit", "-q", "-m", f"Firefox {a.version}", cwd=src)

    l10n = os.path.join(dest, "l10n")
    if not os.path.isdir(os.path.join(l10n, ".git")):
        run("git", "clone", "--filter=blob:none", "--sparse", "--no-checkout", L10N_REPO, l10n)
    run("git", "sparse-checkout", "set", *a.locales.split(), cwd=l10n)
    run("git", "fetch", "--depth", "1", "origin", a.l10n_rev, cwd=l10n)
    run("git", "checkout", "-q", a.l10n_rev, cwd=l10n)
    print(f"Pronto: {src} e {l10n}/pt-BR")


if __name__ == "__main__":
    main()
