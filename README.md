<p align="center">
  <img src="docs/assets/banner.svg" alt="Liz Browser Gecko" width="100%">
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Baixar" src="https://img.shields.io/badge/baixar-Windows%20%7C%20Linux-a855f7?style=for-the-badge"></a>
  <a href="android/"><img alt="Android" src="https://img.shields.io/badge/android-0.2.0-3ddc84?style=for-the-badge"></a>
  <img alt="Motor" src="https://img.shields.io/badge/motor-Gecko%20161-8f56da?style=for-the-badge">
  <img alt="Licença" src="https://img.shields.io/badge/licen%C3%A7a-MPL%202.0-5b21b6?style=for-the-badge">
  <img alt="Idiomas" src="https://img.shields.io/badge/idiomas-41-c48cff?style=for-the-badge">
</p>

<p align="center">
  Um navegador baseado no Firefox para quem vive com muitas abas abertas.<br>
  Barra lateral no estilo do Zen (ou abas na horizontal, que o Zen não tem), com espaços, Essenciais, pastas, espiada e modo compacto.<br>
  Leve, sem telemetria, em 41 idiomas (português do Brasil por padrão), para <b>Windows</b> e <b>Linux</b>.
</p>

<p align="center"><a href="https://liz-browser.github.io/"><b>Site do Liz</b></a> · <a href="../../releases/latest">Baixar</a> · <a href="https://liz-browser.github.io/#android">Liz para Android</a> · <a href="https://liz-browser.github.io/patchnotes.html">Patch notes</a> · <a href="CODE_SIGNING_POLICY.md">Code signing policy</a> · <a href="https://liz-browser.github.io/privacidade.html">Privacidade</a></p>

<p align="center">
  <img src="docs/assets/print-principal.png" alt="Liz Browser com a barra lateral, Essenciais, espaço e pastas" width="90%">
</p>

> *English summary at the bottom.*

## Baixar

Vá em **[Releases](../../releases)** e baixe:

| Sistema | Arquivo | Como instalar |
|---|---|---|
| Windows 10/11 (64 bits) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Abra o instalador. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (instala para o seu usuário, sem sudo). |

O Liz avisa sozinho quando sai uma versão nova ("Reiniciar e atualizar"). No Linux isso funciona quando ele foi instalado pelo `install.sh` (pasta do seu usuário).

## Por que o Liz

- **Organiza as abas por assunto.** Cada espaço tem as suas abas e pastas; os sites que você mais usa ficam nos Essenciais, sempre à mão.
- **Gasta menos memória.** Usa o mesmo motor do Zen com cerca de 40% menos RAM nas mesmas páginas (veja [Desempenho](#desempenho)).
- **Não te vigia.** Sem telemetria, sem Pocket, sem IA local e sem sugestões patrocinadas.
- **Bloqueia anúncios.** O uBlock Origin já vem instalado, e a VPN grátis do Firefox fica a um clique.
- **É livre.** Código aberto (MPL 2.0), feito sobre o Firefox sem mexer no código C++/Rust dele.

## O que o Liz tem

- **Introdução** na primeira abertura: tema, cor, abas na vertical ou na horizontal e ícone, com o cubo girando como um cubo mágico.
- **Abas na vertical ou na horizontal**: o Liz tem os dois painéis, e o Zen só tem o vertical. Na horizontal fica tudo numa fileira no alto: espaços, Essenciais, abas, Biblioteca, conta, extensões e menu. Troque na introdução ou em *Configurações › Geral › Layout do navegador*.
- **Espaços**: grupos de abas com nome e cor. O "+" do rodapé abre o painel *Criar um espaço* na barra lateral, e as bolinhas do rodapé levam a cada espaço. Troque também com `Alt+1..9`, `Ctrl+Alt+Q/E`, `Ctrl+Alt+←/→` ou `Ctrl + roda do mouse` na barra lateral.
- **Menu do espaço** (⋯ no nome do espaço), como o do Zen: alterar nome, ícone e tema, **definir perfil** (as abas novas do espaço abrem num container do Firefox), descarregar o espaço, **compartilhar** (copia os links das abas), nova pasta e **regras de direcionamento** (sites que sempre abrem naquele espaço).
- **Essenciais**: abas fixadas em grade, iguais em todos os espaços; botão direito → *Voltar ao endereço fixado*.
- **Pastas** como as do Zen: ficam em cima das abas, com o ícone na cor do espaço, e abrem ou fecham com um clique na linha. Arraste uma aba para cima de uma pasta fechada e ela entra lá sem abrir a pasta. A pasta continua lá mesmo vazia, até você excluir, e o ⋯ ao lado do nome tem renomear, mover para outro espaço e excluir.
- **Modo compacto** (`Ctrl+Alt+C`): a barra lateral desliza para fora e volta ao passar o mouse na borda; clique no botão para fixar. Ela fica aberta enquanto um menu está aberto e quando o espaço não tem nenhuma aba.
- **Espiada (Glance)**: `Alt + clique` num link abre a página num cartão por cima da atual. `Esc` fecha; dá para abrir como aba ou dividir a tela.
- **Biblioteca** (canto inferior): mídia, downloads, favoritos, espaços e histórico.
- **Bloqueador de anúncios**: o uBlock Origin já vem instalado e ligado, como o bloqueador do Brave.
- **VPN embutida**: o botão no alto da barra lateral liga a VPN grátis do Firefox (50 GB por mês, com conta Mozilla; depende do país).
- **Paleta** (`Ctrl+T`): pesquise, digite um endereço, troque de aba ou rode um comando.
- **Copiar endereço** (`Ctrl+Shift+C`) e **como Markdown** (`Ctrl+Alt+Shift+C`).
- **Renomear aba**: clique duplo no nome da aba.
- **Controle de mídia** no pé da barra lateral quando outra aba está tocando.
- **Repouso**: botão "−" na aba descarrega da memória; abas paradas há 15 minutos vão para o repouso sozinhas (menos as fixadas, as que tocam som ou usam câmera). Abas em repouso ficam apagadas.
- **Sync de espaços**: espaços, pastas, abas e Essenciais espelhados entre PCs na mesma Conta Firefox (motor próprio `lizspaces`).
- **41 idiomas**, os mesmos do Zen: troque em *Configurações › Geral › Idioma*.
- **Atualização automática**: o Liz avisa quando sai uma versão nova e mostra as novidades, na pasta *Liz Patch Notes*, depois de atualizar.
- Tela dividida, tradução local da página, `Ctrl+Tab` na ordem de uso.

## Desempenho

O Liz usa o mesmo motor do Zen (Gecko, do Firefox), mas vem mais enxuto. Medido no mesmo PC, cada navegador num perfil novo, com as mesmas páginas (média de 2 rodadas):

| | Liz Gecko 1.3.7 | Zen 1.25.1b | Diferença |
|---|---|---|---|
| 1 aba | **~700 MB** · 7 processos | ~1.350 MB · 15 processos | **−48%** |
| 5 abas | **~1.315 MB** · 12 processos | ~2.145 MB · 22–25 processos | **−39%** |

Medido em 7/12/2026. Na 1.3.6, antes dos ajustes de memória da 1.3.7, eram ~815 MB com 1 aba e ~1.335 MB com 5 abas.

O que deixa o Liz mais leve:

- no máximo 6 processos de página (`dom.ipc.processCount`);
- sem telemetria, sem IA local do Firefox e sem Pocket;
- só 1 página antiga guardada na memória para o Voltar (`browser.sessionhistory.max_total_viewers = 1`);
- sem processo de reserva, e abas do mesmo site dividem um processo (sites diferentes continuam separados);
- cache em memória de até 32 MB (o resto fica no disco);

O motor do Firefox já tem partes centrais em Rust (Stylo para o CSS, WebRender para desenhar a tela). O que mais pesa são as páginas abertas, não a casca do navegador: uma versão anterior do Liz feita em Rust sobre o WebView2 gastou praticamente o mesmo com 5 abas (~1,4 GB). Detalhes e método em [`docs/memoria.md`](docs/memoria.md); para repetir a medida, rode `scripts/local/comparar-zen.ps1`.

## Em imagens

<table>
  <tr>
    <td width="50%"><img src="docs/assets/print-pesquisa.png" alt="Caixa de pesquisa"></td>
    <td width="50%"><img src="docs/assets/print-espiada.png" alt="Espiada (Glance)"></td>
  </tr>
  <tr>
    <td align="center"><b>Caixa de pesquisa</b> (Ctrl+T ou Nova aba): abas abertas, histórico, favoritos e comandos.</td>
    <td align="center"><b>Espiada</b> (Alt + clique num link): a página abre num cartão por cima da atual.</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/assets/print-horizontal.png" alt="Liz com as abas na horizontal"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Abas na horizontal</b> (o Zen não tem): espaços, Essenciais, pastas, abas, Biblioteca, conta, extensões e menu numa fileira só.</td>
  </tr>
</table>

## Site

O Liz tem um site próprio: **[liz-browser.github.io](https://liz-browser.github.io/)**. Lá estão o download para Windows e Linux, os recursos explicados com animações, a comparação de memória com o Zen e as [patch notes](https://liz-browser.github.io/patchnotes.html) de todas as versões.

<p align="center">
  <a href="https://liz-browser.github.io/"><img src="docs/assets/site-inicio.png" alt="Página inicial do site do Liz, com o cubo mágico em 3D" width="90%"></a>
</p>

<table>
  <tr>
    <td width="50%"><a href="https://liz-browser.github.io/#recursos"><img src="docs/assets/site-recursos.png" alt="Recursos no site"></a></td>
    <td width="50%"><a href="https://liz-browser.github.io/patchnotes.html"><img src="docs/assets/site-patchnotes.png" alt="Patch notes no site"></a></td>
  </tr>
  <tr>
    <td align="center"><b>Recursos</b>: cada função com uma demonstração animada.</td>
    <td align="center"><b>Patch notes</b>: o que mudou em cada versão, com o instalador dela.</td>
  </tr>
</table>

## Identidade visual

O Liz é roxo, com um cubo 3×3 como logo. Dá para trocar o ícone do navegador no *Menu do Liz* (⋯ › Ícone do navegador) ou em *Configurações › Aparência › Mais ícones*. No Windows, a troca vale também para a barra de tarefas, a área de trabalho e o menu Iniciar:

<p align="center">
  <img src="docs/assets/logo-cubo.svg" width="72" alt="Cubo">&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/logo-pride.svg" width="72" alt="Cubo LGBTQIAPN+">&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/icone-frog.svg" width="72" alt="Sapinho">&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/icone-cat.svg" width="72" alt="Gatinho">&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/icone-dog.svg" width="72" alt="Cachorrinho">
</p>
<p align="center"><sub>Cubo · Cubo LGBTQIAPN+ · Sapinho · Gatinho · Cachorrinho</sub></p>

| Cor | Hex | Uso |
|---|---|---|
| ![](https://img.shields.io/badge/-%20-c48cff?style=flat-square) | `#c48cff` | destaque claro, cubo |
| ![](https://img.shields.io/badge/-%20-a855f7?style=flat-square) | `#a855f7` | cor do espaço padrão |
| ![](https://img.shields.io/badge/-%20-8f56da?style=flat-square) | `#8f56da` | cubo, botões |
| ![](https://img.shields.io/badge/-%20-5b21b6?style=flat-square) | `#5b21b6` | cubo (canto escuro) |
| ![](https://img.shields.io/badge/-%20-1d1a24?style=flat-square) | `#1d1a24` | fundo da barra lateral |

Os arquivos ficam em [`docs/assets/`](docs/assets), os ícones do programa em [`branding/liz/`](branding/liz) e os ícones alternativos do Windows em [`icons/`](icons) (gerados por `scripts/make-icons.py`).

## Atalhos

| Atalho | O que faz |
|---|---|
| `Ctrl+T` | Caixa de pesquisa (abrir site, pesquisar, ir para aba, rodar comando) |
| `Alt + clique` num link | Espiada |
| `Ctrl+Shift+C` / `Ctrl+Alt+Shift+C` | Copiar endereço / copiar como Markdown |
| `Alt+1…9` | Ir para o espaço 1…9 |
| `Ctrl+Alt+Q` / `Ctrl+Alt+E` | Espaço anterior / próximo |
| `Ctrl` + roda do mouse na barra lateral | Trocar de espaço |
| `Ctrl+Alt+C` | Modo compacto |
| Clique duplo no nome da aba | Renomear aba |
| `Esc` | Fechar a espiada ou a caixa de pesquisa |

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

1. Aumente `VERSION` em `branding/liz/content/liz.js` e escreva a seção da versão no `CHANGELOG.md` e em `liz-notes.js`.
2. Compile o instalador do Windows (`scripts/gerar-instalador.sh`, com os 41 idiomas) e publique a Release `vX.Y.Z` com ele e o `SHA256SUMS.txt`.
3. A tag dispara o GitHub Actions (`.github/workflows/release.yml`), que compila o Linux (cerca de 1 hora) e anexa o `.tar.xz` e o `SHA256SUMS-linux.txt` na mesma Release. O build do Windows no Actions roda só quando chamado à mão.
4. Os Liz instalados encontram a versão nova pelo ajuste `liz.update.repo` (preenchido no build com o nome do repositório).

Se o build no Actions passar do limite de 6 h, defina as variáveis `LIZ_WINDOWS_RUNNER` / `LIZ_LINUX_RUNNER` com um runner maior ou próprio.

## Assinatura de código (Code signing policy)

O Liz pediu assinatura de código gratuita ao programa de código aberto da SignPath Foundation. Quando aprovado: *Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).* Até lá, o Windows pode mostrar o aviso do SmartScreen ao abrir o instalador (*Mais informações › Executar assim mesmo*).

Só o instalador do Windows compilado pelo GitHub Actions a partir deste repositório é assinado, e cada assinatura é aprovada à mão. Papéis da equipe, regras e privacidade: **[Code signing policy](CODE_SIGNING_POLICY.md)** · **[Política de privacidade](PRIVACY.md)**.

## Contribuir

Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença e marcas

Código sob a [Mozilla Public License 2.0](LICENSE), como o Firefox. O Liz não usa o nome nem o logo do Firefox (marcas da Mozilla). Partes inspiradas no [Zen Browser](https://github.com/zen-browser/desktop) (também MPL 2.0) estão indicadas nos arquivos.

---

## English

**Liz Browser Gecko** is a lightweight Firefox-based browser with a Zen-style sidebar (or horizontal tabs, which Zen lacks): workspaces ("espaços") with per-space container profiles and site routing, pinned Essentials, Zen-style folders you can drop tabs into while closed, compact mode, a Library panel, Glance (Alt+click a link), a command palette (Ctrl+T), tab rename, media controls and cross-device workspace sync. No telemetry. Available in 41 languages (Brazilian Portuguese by default).

- **Download**: see Releases (Windows x64 installer, Linux x86_64 tarball with `install.sh`).
- **Build**: `scripts/fetch-source.py` → `scripts/apply.py` → `./mach build` (see above). Windows builds run inside MozillaBuild.
- **Release**: bump `VERSION` in `liz.js`, publish the `vX.Y.Z` release with the locally built Windows installer; the tag triggers GitHub Actions, which builds Linux and attaches it to the same release. Installed copies auto-detect new versions.
- **Performance**: same engine as Zen, but 39–48% less RAM with the same pages (~700 MB vs ~1,350 MB with 1 tab; ~1,315 MB vs ~2,145 MB with 5 tabs). See `docs/memoria.md`.
- **Code**: the whole UI lives in `branding/liz/content/liz.js` + `liz.css`; Firefox's C++/Rust code is untouched.
- **License**: MPL-2.0.
- **Code signing policy**: [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md). Free code signing provided by SignPath.io, certificate by SignPath Foundation (application pending). **Privacy policy**: [PRIVACY.md](PRIVACY.md).
