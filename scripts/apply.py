#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Aplica o Liz Browser Gecko no codigo do Firefox. Pode rodar varias vezes.

    python3 scripts/apply.py --src ../firefox --platform linux --l10n-base ../l10n

O que faz:
  1. copia branding/liz para <src>/browser/branding/liz;
  2. liga liz.css e liz.js em todas as janelas (browser.xhtml e browser-main.js);
  3. Windows: instalador com nome proprio (nao mistura com o Firefox);
  4. grava <src>/mozconfig = mozconfigs/common + mozconfigs/<plataforma> + traducao + extras;
  5. opcional: --update-repo dono/repo grava o repositorio do GitHub de onde o Liz baixa atualizacoes.
"""
import argparse
import os
import platform
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(p):
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def write(p, text):
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def edit_once(path, marker, old, new):
    text = read(path)
    if marker in text:
        print(f"   ja aplicado: {path}")
        return
    # o codigo pode estar com fim de linha \r\n (checkout no Windows)
    nl = "\r\n" if "\r\n" in text else "\n"
    old_n, new_n = old.replace("\n", nl), new.replace("\n", nl)
    if old_n not in text:
        sys.exit(f"ERRO: nao achei o ponto de insercao em {path}. A versao do Firefox mudou? Veja FIREFOX_VERSION.")
    write(path, text.replace(old_n, new_n, 1))
    print(f"   alterado: {path}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", required=True, help="pasta do codigo do Firefox")
    ap.add_argument("--platform", choices=["windows", "linux"], default="windows" if os.name == "nt" else "linux")
    ap.add_argument("--l10n-base", help="pasta que contem pt-BR/ (firefox-l10n); sem ela o Liz sai so em ingles")
    ap.add_argument("--update-repo", default=os.environ.get("LIZ_UPDATE_REPO", ""), help='"dono/repositorio" no GitHub para o atualizador')
    ap.add_argument("--jobs", type=int, default=0, help="MOZ_PARALLEL_BUILD (0 = automatico)")
    ap.add_argument("--extra", action="append", default=[], help="linha extra para o mozconfig (pode repetir)")
    ap.add_argument("--mozconfig", help="usar este mozconfig pronto em vez de gerar um (build local)")
    a = ap.parse_args()

    src = os.path.abspath(a.src)
    if not os.path.isfile(os.path.join(src, "mach")):
        sys.exit(f"ERRO: {src} nao parece o codigo do Firefox (falta o mach)")

    print("== 1/4 Marca do Liz")
    dst = os.path.join(src, "browser", "branding", "liz")
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(os.path.join(ROOT, "branding", "liz"), dst)
    if a.update_repo:
        if not re.fullmatch(r"[\w.-]+/[\w.-]+", a.update_repo):
            sys.exit("ERRO: --update-repo deve ser dono/repositorio")
        pref = os.path.join(dst, "pref", "firefox-branding.js")
        text = read(pref)
        text, n = re.subn(r'pref\("liz\.update\.repo", "[^"]*"\);', f'pref("liz.update.repo", "{a.update_repo}");', text)
        if n != 1:
            sys.exit("ERRO: nao achei liz.update.repo em firefox-branding.js")
        write(pref, text)
        print(f"   atualizacoes de: github.com/{a.update_repo}")

    print("== 2/4 Interface do Liz (liz.css e liz.js em todas as janelas)")
    edit_once(
        os.path.join(src, "browser", "base", "content", "browser.xhtml"),
        "chrome://branding/content/liz.css",
        '  <link rel="localization" href="branding/brand.ftl"/>',
        '  <link rel="stylesheet" href="chrome://branding/content/liz.css" />\n\n  <link rel="localization" href="branding/brand.ftl"/>',
    )
    edit_once(
        os.path.join(src, "browser", "base", "content", "browser-main.js"),
        "chrome://branding/content/liz.js",
        "window.onload = gBrowserInit.onLoad.bind(gBrowserInit);",
        '// Liz Browser: espacos, essenciais, pastas e menu do Liz\n'
        'Services.scriptloader.loadSubScript("chrome://branding/content/liz.js", this);\n\n'
        "window.onload = gBrowserInit.onLoad.bind(gBrowserInit);",
    )

    print("== 3/4 Instalador do Windows com nome proprio")
    nsi = os.path.join(src, "browser", "installer", "windows", "nsis", "defines.nsi.in")
    if os.path.exists(nsi):
        text = read(nsi)
        if '"LizGecko"' in text:
            print(f"   ja aplicado: {nsi}")
        else:
            new = re.sub(r'(!define AppName\s+)"Firefox"', r'\1"LizGecko"', text)
            new = re.sub(r'(!define AppRegName\s+)"Firefox"', r'\1"LizGecko"', new)
            if new == text:
                sys.exit(f"ERRO: nao consegui alterar {nsi}")
            write(nsi, new)
            print(f"   alterado: {nsi}")

    print("== 4/4 mozconfig")
    if a.mozconfig:
        target = os.path.join(src, "mozconfig")
        # so copia se mudou: um mozconfig diferente obriga a reconfigurar (e recompilar) tudo
        if not os.path.exists(target) or read(target) != read(a.mozconfig):
            shutil.copyfile(a.mozconfig, target)
        print(f"   {target} (copiado de {a.mozconfig})")
        print("Pronto.")
        return
    parts = [read(os.path.join(ROOT, "mozconfigs", "common")), read(os.path.join(ROOT, "mozconfigs", a.platform))]
    gen = ["# --- gerado por scripts/apply.py"]
    if a.l10n_base:
        l10n = os.path.abspath(a.l10n_base).replace("\\", "/")
        if not os.path.isdir(os.path.join(l10n, "pt-BR")):
            sys.exit(f"ERRO: {l10n}/pt-BR nao existe (rode scripts/fetch-source.py)")
        gen.append(f"ac_add_options --with-l10n-base={l10n}")
    jobs = a.jobs or max(1, (os.cpu_count() or 2))
    gen.append(f"mk_add_options MOZ_PARALLEL_BUILD={jobs}")
    gen += a.extra
    write(os.path.join(src, "mozconfig"), "\n".join(parts) + "\n" + "\n".join(gen) + "\n")
    print(f"   {os.path.join(src, 'mozconfig')} ({a.platform}, {jobs} processos)")
    print("Pronto.")


if __name__ == "__main__":
    main()
