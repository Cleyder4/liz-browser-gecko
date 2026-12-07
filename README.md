# Liz Browser Gecko

Navegador baseado no Firefox (motor Gecko), com a barra lateral no estilo do Zen: **espaços**, **Essenciais**, **pastas**, **modo compacto**, **biblioteca**, **espiada (Glance)** e uma **paleta de comandos**. Em português do Brasil, sem telemetria, para **Windows** e **Linux**.

> *English summary below.*

## Baixar

Vá em **[Releases](../../releases)** e baixe:

| Sistema | Arquivo | Como instalar |
|---|---|---|
| Windows 10/11 (64 bits) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Abra o instalador. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (instala para o seu usuário, sem sudo). |

O Liz avisa sozinho quando sai uma versão nova ("Reiniciar e atualizar"). No Linux isso funciona quando ele foi instalado pelo `install.sh` (pasta do seu usuário).

## O que o Liz tem

- **Espaços**: grupos de abas com nome e cor; `Alt+1..9`, `Ctrl+Alt+Q/E`, `Ctrl+Alt+←/→` ou `Ctrl + roda do mouse` na barra lateral para trocar.
- **Essenciais**: abas fixadas em grade, iguais em todos os espaços; botão direito → *Voltar ao endereço fixado*.
- **Pastas** (grupos de abas) com ícone, mover entre espaços, arrastar.
- **Modo compacto** (`Ctrl+Alt+C`): a barra lateral some e aparece ao passar o mouse na borda; clique no botão para fixar.
- **Espiada (Glance)**: `Alt + clique` num link abre a página num cartão por cima da atual. `Esc` fecha; dá para abrir como aba ou dividir a tela.
- **Biblioteca** (canto inferior): mídia, downloads, favoritos, espaços e histórico.
- **Paleta** (`Ctrl+T`): pesquise, digite um endereço, troque de aba ou rode um comando.
- **Copiar endereço** (`Ctrl+Shift+C`) e **como Markdown** (`Ctrl+Alt+Shift+C`).
- **Renomear aba**: clique duplo no nome da aba.
- **Controle de mídia** no pé da barra lateral quando outra aba está tocando.
- **Repouso**: botão "−" na aba descarrega da memória; abas em repouso ficam apagadas.
- **Sync de espaços**: espaços, pastas, abas e Essenciais espelhados entre PCs na mesma Conta Firefox (motor próprio `lizspaces`).
- Tela dividida, abas verticais, tradução local da página, `Ctrl+Tab` na ordem de uso.

## Compilar

Precisa de ~40 GB livres, 16 GB de RAM e algumas horas na primeira vez.

```sh
# 1. baixa o Firefox (versão em FIREFOX_VERSION) e a tradução pt-BR (revisão em L10N_REVISION)
python3 scripts/fetch-source.py --dest ../b            # no Windows, acrescente --git-init
# 2. aplica o Liz no código do Firefox e gera o mozconfig
python3 scripts/apply.py --src ../b/firefox --platform linux --l10n-base ../b/l10n   # ou --platform windows
# 3. compila e empacota
cd ../b/firefox
./mach --no-interactive bootstrap --application-choice browser
./mach build
./mach package && ./mach build merge-pt-BR && ./mach build installers-pt-BR
```

- **Windows**: rode tudo no shell do [MozillaBuild](https://firefox-source-docs.mozilla.org/setup/windows_build.html). O instalador sai em `obj-liz/dist/install/sea/`.
- **Linux**: o pacote sai em `obj-liz/dist/`; `scripts/package-linux.sh` junta o atalho e o `install.sh`.
- Depois da primeira compilação, mudanças só em `branding/liz` (JS/CSS) recompilam rápido: `apply.py` de novo e `./mach build faster && ./mach package`.

### Onde mexer

| O quê | Arquivo |
|---|---|
| Toda a interface do Liz (espaços, barra lateral, biblioteca, paleta, atualizador...) | `branding/liz/content/liz.js` |
| Visual | `branding/liz/content/liz.css` |
| Sync de espaços | `branding/liz/content/LizSync.sys.mjs` |
| Ajustes padrão (`liz.*` e do Firefox) | `branding/liz/pref/firefox-branding.js` |
| Página de novidades | `branding/liz/content/liz-notes.html` / `.js` |
| Opções de compilação | `mozconfigs/` |
| Como o Liz entra no código do Firefox | `scripts/apply.py` |

O Liz não mexe no código C++/Rust do Firefox: ele entra como uma marca (`browser/branding/liz`) e um script carregado em cada janela. Isso deixa fácil acompanhar versões novas do Firefox: troque `FIREFOX_VERSION`, rode `apply.py` e teste.

## Lançar uma versão

1. Aumente `VERSION` em `branding/liz/content/liz.js` e escreva a seção da versão no `CHANGELOG.md`.
2. `git tag vX.Y.Z && git push origin vX.Y.Z`.
3. O GitHub Actions (`.github/workflows/release.yml`) compila Windows e Linux e publica a Release com os arquivos e o `SHA256SUMS.txt`. Os Liz instalados encontram a versão nova pelo ajuste `liz.update.repo` (preenchido no build com o nome do repositório).

Compilar o Firefox leva de 2 a 5 horas num runner comum do GitHub (o limite é 6 h). Se estourar, defina as variáveis `LIZ_WINDOWS_RUNNER` / `LIZ_LINUX_RUNNER` com um runner maior ou próprio.

## Contribuir

Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença e marcas

Código sob a [Mozilla Public License 2.0](LICENSE), como o Firefox. O Liz não usa o nome nem o logo do Firefox (marcas da Mozilla). Partes inspiradas no [Zen Browser](https://github.com/zen-browser/desktop) (também MPL 2.0) estão indicadas nos arquivos.

---

## English

**Liz Browser Gecko** is a Firefox-based browser with a Zen-style sidebar: workspaces ("espaços"), pinned Essentials, folders, compact mode, a Library panel, Glance (Alt+click a link), a command palette (Ctrl+T), tab rename, media controls and cross-device workspace sync. UI language is Brazilian Portuguese.

- **Download**: see Releases (Windows x64 installer, Linux x86_64 tarball with `install.sh`).
- **Build**: `scripts/fetch-source.py` → `scripts/apply.py` → `./mach build` (see above). Windows builds run inside MozillaBuild.
- **Release**: bump `VERSION` in `liz.js`, push a `vX.Y.Z` tag; GitHub Actions builds both platforms and publishes the release. Installed copies auto-detect it.
- **Code**: the whole UI lives in `branding/liz/content/liz.js` + `liz.css`; Firefox's C++/Rust code is untouched.
- **License**: MPL-2.0.
