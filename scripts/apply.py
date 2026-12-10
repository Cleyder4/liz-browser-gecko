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
  4. Windows: icones do Liz (cubo LGBTQIAPN+, sapinho, gatinho, cachorrinho) em
     Configuracoes > Aparencia > Mais icones, no lugar dos icones do Firefox; e copia overlay/
     por cima do codigo (cubo do Liz no lugar da raposa e da logo do Firefox);
  5. grava <src>/mozconfig = mozconfigs/common + mozconfigs/<plataforma> + traducao + extras;
  6. opcional: --update-repo dono/repo grava o repositorio do GitHub de onde o Liz baixa atualizacoes.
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


# Icones do Liz no seletor "Mais icones" (so Windows). Os ids de recurso do Firefox (1100..1107)
# sao reaproveitados: o .ico de cada um e trocado pelo desenho do Liz e a lista passa a ter so os do Liz.
LIZ_ICONS = [
    # (id no catalogo, arquivo em icons/, .ico do Firefox substituido, id do recurso, en-US, pt-BR)
    ("pride", "cubo-lgbt", "pride", 1106, "LGBTQIAPN+ cube", "Cubo LGBTQIAPN+"),
    ("frog", "sapinho", "retro2004", 1100, "Frog", "Sapinho"),
    ("cat", "gatinho", "retro2017", 1101, "Kitten", "Gatinho"),
    ("dog", "cachorrinho", "pixelated", 1104, "Puppy", "Cachorrinho"),
]


def apply_icons(src, l10n_base):
    shell = os.path.join(src, "browser", "components", "shell")
    for _, name, target, _, _, _ in LIZ_ICONS:
        shutil.copyfile(os.path.join(ROOT, "icons", name + ".ico"), os.path.join(shell, "icons", target + ".ico"))
    # o liz.exe so pega os .ico novos se o splash.rc for recompilado
    rc = os.path.join(src, "browser", "app", "splash.rc")
    if os.path.exists(rc):
        os.utime(rc, None)

    mgr = os.path.join(shell, "CustomIconManager.sys.mjs")
    text = read(mgr)
    if "liz-icons" in text:
        print(f"   ja aplicado: {mgr}")
    else:
        nl = "\r\n" if "\r\n" in text else "\n"
        entries = [
            "  default: Object.freeze({",
            "    iconResourceId: 0,",
            '    preview: "chrome://branding/content/icon64.png",',
            '    l10nId: "liz-browser-icon-cube",',
            "  }),",
        ]
        for key, _, target, res, _, _ in LIZ_ICONS:
            entries += [
                f"  {key}: Object.freeze({{",
                f"    iconResourceId: {res},",
                f'    preview: "chrome://browser/content/icons/{target}.ico",',
                f'    l10nId: "liz-browser-icon-{key}",',
                "  }),",
            ]
        block = nl.join(["// liz-icons: so os icones do Liz (gerados por scripts/make-icons.py)",
                         "export const ICON_CATALOG = Object.freeze({", *entries, "});"])
        new, n = re.subn(r"export const ICON_CATALOG = Object\.freeze\(\{.*?\r?\n\}\);", lambda m: block, text, count=1, flags=re.S)
        if n != 1:
            sys.exit(f"ERRO: nao achei ICON_CATALOG em {mgr}")
        write(mgr, new)
        print(f"   alterado: {mgr}")

    # sem o grupo "Bonus" (pedia para tornar o navegador padrao e fixar na barra de tarefas)
    edit_once(
        os.path.join(src, "browser", "components", "preferences", "preferences.js"),
        'groupIds: ["browserIconBasic"],',
        'groupIds: ["browserIconBasic", "browserIconBonus"],',
        'groupIds: ["browserIconBasic"],',
    )

    ftls = [(os.path.join(src, "browser", "locales", "en-US", "browser", "preferences", "browserIcon.ftl"), 4, "Cube")]
    if l10n_base:
        ftls.append((os.path.join(l10n_base, "pt-BR", "browser", "browser", "preferences", "browserIcon.ftl"), 5, "Cubo"))
    for ftl, col, cube in ftls:
        if not os.path.exists(ftl):
            print(f"   (sem {ftl})")
            continue
        text = read(ftl)
        if "liz-browser-icon-cube" in text:
            print(f"   ja aplicado: {ftl}")
            continue
        nl = "\r\n" if "\r\n" in text else "\n"
        add = ["", "## Icones do Liz", "", "liz-browser-icon-cube =", f"    .label = {cube}"]
        for icon in LIZ_ICONS:
            add += ["", f"liz-browser-icon-{icon[0]} =", f"    .label = {icon[col]}"]
        write(ftl, text.rstrip() + nl + nl.join(add) + nl)
        print(f"   alterado: {ftl}")


# Cor do Liz em Configuracoes > Aparencia (as mesmas do SPACE_COLORS do liz.js). Grava liz.ui.color,
# que o liz.js aplica em todos os espacos.
LIZ_COLORS = [
    ("#a855f7", "Purple", "Roxo"), ("#ec4899", "Pink", "Rosa"), ("#3b82f6", "Blue", "Azul"),
    ("#22c55e", "Green", "Verde"), ("#f59e0b", "Yellow", "Amarelo"), ("#ef4444", "Red", "Vermelho"),
    ("#14b8a6", "Teal", "Turquesa"), ("#94a3b8", "Silver", "Prata"), ("#71717a", "Gray", "Cinza"),
    ("#0a0a0a", "Black", "Preto"),
]


def dark(c):
    """A cor misturada com o fundo escuro do Liz (45%), igual ao degrade da introducao."""
    a = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    b = (0x12, 0x0f, 0x18)
    return "#" + "".join(f"{round(x * .45 + y * .55):02x}" for x, y in zip(a, b))


def apply_color_setting(src, l10n_base):
    prefs_dir = os.path.join(src, "browser", "components", "preferences")
    edit_once(
        os.path.join(prefs_dir, "preferences.js"),
        '"lizColor",',
        '    groupIds: [\n      "appearance",\n      "browserTheme",',
        '    groupIds: [\n      "appearance",\n      "lizColor",\n      "browserTheme",',
    )
    mjs = os.path.join(prefs_dir, "config", "appearance.mjs")
    options = ",\n".join(
        f'      {{ value: "{c}", l10nId: "liz-color-{en.lower()}", controlAttrs: {{ imagesrc: lizSwatch("{c}", "{dark(c)}") }} }}'
        for c, en, _ in LIZ_COLORS)
    setting = (
        "// liz-color: cor do Liz (espacos, aba ativa e detalhes)\n"
        "function lizSwatch(c, d) {\n"
        "  let svg = `<svg xmlns='http://www.w3.org/2000/svg' width='72' height='44'><defs><linearGradient id='g' x2='1' y2='1'>"
        "<stop offset='0' stop-color='${c}'/><stop offset='1' stop-color='${d}'/></linearGradient></defs>"
        "<rect x='.5' y='.5' width='71' height='43' rx='10' fill='url(%23g)' stroke='%23ffffff' stroke-opacity='.18'/></svg>`;\n"
        "  return \"data:image/svg+xml,\" + svg.replace(/#/g, \"%23\");\n"
        "}\n"
        'Preferences.addAll([{ id: "liz.ui.color", type: "string" }]);\n'
        "Preferences.addSetting({\n"
        '  id: "liz-color-chooser",\n'
        '  pref: "liz.ui.color",\n'
        '  get: val => val || "#a855f7",\n'
        "  set: val => val,\n"
        "});\n\n"
    )
    group = (
        "  lizColor: {\n"
        '    l10nId: "liz-color-group",\n'
        '    iconSrc: "chrome://global/skin/icons/highlights.svg",\n'
        "    headingLevel: 2,\n"
        "    items: [\n"
        "      {\n"
        '        id: "liz-color-chooser",\n'
        '        control: "moz-visual-picker",\n'
        "        options: [\n" + options + ",\n        ],\n"
        "      },\n"
        "    ],\n"
        "  },\n"
    )
    edit_once(mjs, "liz-color", "SettingGroupManager.registerGroups({\n",
              setting + "SettingGroupManager.registerGroups({\n" + group)

    ftls = [(os.path.join(src, "browser", "locales", "en-US", "browser", "preferences", "browserIcon.ftl"), 1,
             "Liz color", "Paints the window, the active tab and the details of every space.")]
    if l10n_base:
        ftls.append((os.path.join(l10n_base, "pt-BR", "browser", "browser", "preferences", "browserIcon.ftl"), 2,
                     "Cor do Liz", "Pinta a janela, a aba ativa e os detalhes de todos os espaços."))
    for ftl, col, title, desc in ftls:
        if not os.path.exists(ftl):
            print(f"   (sem {ftl})")
            continue
        text = read(ftl)
        if "liz-color-group" in text:
            print(f"   ja aplicado: {ftl}")
            continue
        nl = "\r\n" if "\r\n" in text else "\n"
        add = ["", "## Cor do Liz", "", "liz-color-group =", f"    .label = {title}", f"    .description = {desc}"]
        for c in LIZ_COLORS:
            add += [f"liz-color-{c[1].lower()} =", f"    .label = {c[col]}"]
        write(ftl, text.rstrip() + nl + nl.join(add) + nl)
        print(f"   alterado: {ftl}")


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

    print("== 1/5 Marca do Liz")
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

    print("== 2/5 Interface do Liz (liz.css e liz.js em todas as janelas)")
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

    print("== 3/5 Instalador do Windows com nome proprio")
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

    print("== 4/5 Icones do Liz (Mais icones) e cubo do Liz no lugar das logos do Firefox")
    apply_icons(src, a.l10n_base)
    apply_color_setting(src, a.l10n_base)
    over = os.path.join(ROOT, "overlay")
    n = 0
    for base, _, files in os.walk(over):
        for f in files:
            rel = os.path.relpath(os.path.join(base, f), over)
            target = os.path.join(src, rel)
            if not os.path.exists(target):
                print(f"   aviso: {rel} nao existe mais no Firefox (ignorado)")
                continue
            shutil.copyfile(os.path.join(base, f), target)
            n += 1
    print(f"   {n} imagens do Firefox trocadas pelo cubo do Liz (overlay/)")
    # create_rc.py pergunta ao git a data do milestone.txt; num repositorio sem commits (fetch-source.py
    # --git-init) o git falha e o liz.exe nao recompila. Sem a data, o Firefox ja usa um valor padrao.
    edit_once(
        os.path.join(src, "config", "create_rc.py"),
        "except Exception:  # liz",
        "    except MissingVCSTool:\n",
        "    except Exception:  # liz: tambem repositorio sem commits\n",
    )

    # 1.4.4: o pacote leva a pasta distribution/ (uBlock Origin ja instalado); o Firefox so empacota
    # essa pasta nos builds da Mozilla
    edit_once(
        os.path.join(src, "browser", "installer", "package-manifest.in"),
        "; liz: distribution",
        "#if defined(BUILT_BY_MOZILLA)" + chr(10) + "@RESPATH@/distribution/*" + chr(10) + "#endif",
        "; liz: distribution" + chr(10) + "@RESPATH@/distribution/*",
    )

    print("== 5/5 mozconfig")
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
