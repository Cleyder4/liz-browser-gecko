# Liz Browser Gecko (fork do Firefox)

O Liz com o motor do Firefox (Gecko 161.0.1), ao lado do Liz de sempre (WebView2). Os dois convivem: nomes, pastas, perfil e registro são separados.

## Onde está cada coisa
- **Instalador (pt-BR):** `dist\liz-gecko-1.0-setup-pt-BR.exe`
- **Instalado em:** `%LOCALAPPDATA%\Programs\Liz Browser Gecko` (atalho "Liz Gecko" na área de trabalho e no Iniciar)
- **Perfil (seus dados):** `%APPDATA%\Mozilla\Liz` (o Liz atual usa `%APPDATA%\Liz`, que não é tocado)
- **Código do Firefox:** `C:\mozilla-source\firefox` (objdir `obj-liz`)
- **Memória comparada:** `memoria.md` · **Revisão completa:** `REVISAO.md`

## O que o Liz Gecko tem
- Marca Liz Browser Gecko: cubo 3x3 roxo (com opção LGBTQIAPN+ e ícones em pixel), visual roxo, instalador em português.
- Barra lateral no estilo do Zen: endereço na barra lateral, Essenciais (Discord, GitHub, Google) em grade 3x3, espaço "Espaço", pontos de espaços no rodapé.
- Espaços: criar, renomear, cor, mover, apagar; abas e pastas ficam no espaço delas; Alt+1..9 e Ctrl+Alt+setas trocam de espaço.
- Pastas com ícone em pixel e animação; mover para outro espaço, subir/descer, renomear, desagrupar, apagar (botão direito no nome da pasta).
- Espaço "Novidades" com a pasta "Liz Browser Updates" e a página de notas.
- Menus de botão direito na aba, no espaço, na pasta e no cubo.
- Tela dividida, abas verticais, descarregar abas paradas, tradução local, sem telemetria. Nova aba vazia (como no Zen).
- 1.1: foto da conta no rodapé da barra lateral; paleta de comandos (Ctrl+T); botão "−" na aba para pôr em repouso; atualizador automático; espaços, pastas, abas e Essenciais espelhados entre PCs na mesma Conta Firefox (motor próprio do Sync, `LizSync.sys.mjs`, inspirado no Zen, MPL 2.0).
- 1.2: barra lateral no estilo do Zen: linha do topo com ⋯ (menu do app, com "Menu do Liz…"), modo compacto e navegação; botões de copiar endereço e painel do site na barra de endereço; menu "…" do espaço completo (nome, ícone, tema, gerenciar, descarregar, criar, excluir); linha "↓ Limpar" acima de Nova aba; botões da janela e foto da conta no canto superior direito; "Nova pasta" no botão direito.

## Atualizações
- O Liz procura `liz-gecko-setup.exe` + `liz-gecko-versao.txt` em `Documentos\liz-gecko\dist` (ou na pasta do ajuste `liz.update.source`, por exemplo uma pasta do OneDrive para outros PCs).
- Para publicar uma versão: aumente `VERSION` em `liz.js` e rode `bash scripts/gerar-instalador.sh`.

## Como recompilar
Tudo pelo MozillaBuild (`C:\mozilla-source\mb.ps1 -Cmd "<comando bash>"`):
1. `scripts/aplicar.ps1`: copia `branding/liz` para o código do Firefox e liga `liz.css`/`liz.js` (`browser.xhtml`, `browser-main.js`, `defines.nsi.in`). Pode rodar várias vezes.
2. Primeira vez: `./mach bootstrap` e `./mach build` (~1 h). Depois de mudar só a marca/JS/CSS: `bash /c/mozilla-source/repack.sh` (~3 min).
3. Instalador pt-BR: `./mach build installers-pt-BR`. O idioma vem de `C:\mozilla-source\l10n\pt-BR`.
   - O empacotamento exige um repositório: já foi feito `git init` em `C:\mozilla-source\firefox` e um ajuste em `python/mozbuild/mozbuild/artifact_commands.py` (usa o git do PATH).
4. O instalador sai em `obj-liz\dist\liz-161.0.1.pt-BR.win64.installer.exe`; copie para `dist\`.
5. Instalar sem perguntas: `instalador.exe /INI=C:\mozilla-source\install.ini`. O instalador cria um atalho "Liz.lnk" a mais; apague-o e fique com "Liz Gecko.lnk".
6. Teste com Marionette: `scripts\abrir-teste.ps1` (perfil de teste) + `scripts\inspecionar.py`.

## Licença
O código do Firefox é MPL 2.0. Ao distribuir o Liz, o código-fonte das partes modificadas precisa estar disponível. "Firefox" e o logo da raposa são marcas da Mozilla e não aparecem no Liz.
