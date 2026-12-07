# Revisão completa: Liz Browser Gecko 1.0

Feita em 07/12/2026 no build instalado (Firefox 161.0.1, pt-BR), num perfil de teste, com Marionette.

## Testado e funcionando
- Abre como app separado ("Liz Gecko"), sem mexer no Liz atual nem no navegador padrão.
- Essenciais Discord, GitHub e Google em grade 3x3, com ícone; adicionar/remover pelo botão direito na aba.
- Espaço "Espaço"; criar, renomear, trocar cor, mover e apagar espaços; trocar pelos pontos do rodapé, Alt+1..9 e Ctrl+Alt+setas.
- Abas novas ficam no espaço de quem abriu; abas e pastas de outros espaços ficam escondidas.
- Pastas com ícone em pixel (fechada/aberta) e animação ao abrir; **mover a pasta para outro espaço**, subir/descer, renomear, desagrupar, apagar, abrir/fechar todas.
- Espaço "Novidades" com a pasta "Liz Browser Updates" e a página de notas.
- Cubo 3x3 com opção LGBTQIAPN+ e ícones em pixel (sapo, gato, cachorro); menu principal completo.
- Endereço na barra lateral (estilo Zen), modo compacto, tela dividida, janela privada com a interface Liz.
- Espaços, abas escondidas e pastas continuam iguais depois de fechar e abrir.

## Bugs encontrados e corrigidos nesta revisão
- A interface Liz não carregava (o script esperava algo que ainda não existia na hora).
- A barra de endereço na lateral ficava espremida (22 px); agora ocupa a largura toda.
- Os Essenciais não ficavam em grade.
- O botão do cubo caía no menu de "mais ferramentas".
- Uma aba de outro espaço aparecia no espaço Novidades.
- A página de nova aba do Firefox ficava em branco quebrada: agora a nova aba é vazia de propósito, como no Zen (e gasta um processo a menos).
- O instalador criava o atalho "Liz" (mesmo nome do Liz atual): renomeado para "Liz Gecko".

## Problemas conhecidos
- **Pasta vazia não existe:** no Firefox uma pasta (grupo de abas) precisa de pelo menos uma aba; "Nova pasta" abre uma aba junto.
- **Pastas dentro de pastas** não existem (o Firefox não suporta).
- Os botões da janela (minimizar, maximizar, fechar) ocupam uma linha própria no topo da barra lateral.
- Os Essenciais mostram uma letra colorida até o site ser aberto a primeira vez.
- Os espaços usam quadrados coloridos, não ícones escolhidos.
- Sem atualização automática: para atualizar, recompile e reinstale.
- Reinstalar recria o atalho extra "Liz.lnk" (corrigir o nome do atalho na marca numa próxima versão).
- Começa com ~700 MB (o Liz atual começa com ~330 MB); com várias abas os dois ficam parecidos (ver `memoria.md`).

## Do Liz atual (WebView2) que ainda não veio
- Paleta de comandos na barra de endereço e a biblioteca do Liz.
- Botão "−" para descarregar aba (o Gecko descarrega sozinho quando a memória aperta).
- Animação de abertura e as variações de tema escuro.

## O que falta em relação a outros navegadores
- **Zen:** Glance (prévia de link flutuante), contêiner por espaço, pastas dentro de pastas, mods/temas da loja Zen.
- **Firefox:** nada essencial; Firefox Sync funciona (conta Mozilla). Contêineres via extensão Multi-Account Containers.
- **Edge:** Coleções, modo de eficiência com controle manual, leitura em voz alta integrada.
- **Brave:** bloqueador de anúncios embutido (sugestão: incluir o uBlock Origin ou ligar a proteção rígida contra rastreamento), janela Tor, VPN.
- **Chrome:** extensões da Chrome Web Store (o Gecko usa as do Firefox), sincronização com Google, lista de leitura.

## Próximos passos sugeridos
1. Corrigir o nome do atalho na marca e juntar os botões da janela na linha do cubo.
2. Incluir o uBlock Origin já instalado.
3. Trazer a paleta de comandos e o botão "−" do Liz atual.
4. Prévia de link (Glance) e contêiner por espaço.
