// Pagina de novidades do Liz. Para uma versao nova: acrescente um item no topo de RELEASES
// (e, se quiser, um destaque em SPOT). O resto da pagina se monta sozinho.

// ================= conteudo =================
const RELEASES = [
  {
    v: '1.4.4', date: 'dezembro de 2026',
    summary: 'Bloqueador de anúncios e VPN embutidos, barra lateral suave e uma página de novidades mais limpa.',
    new: [
      '<b>uBlock Origin</b> já vem instalado e ligado: bloqueia anúncios e rastreadores, como no Brave',
      '<b>VPN embutida</b>: um botão no alto da barra lateral liga a VPN grátis do Firefox (50 GB por mês, com conta Mozilla)',
      'As novidades de cada atualização abrem dentro da pasta <b>Liz Patch Notes</b>',
    ],
    better: [
      'A barra lateral do modo compacto <b>desliza</b> ao aparecer e ao sumir, mesmo com as animações do Windows desligadas',
      'Trocar o logo nas configurações troca também o ícone dos <b>atalhos</b> da área de trabalho, do menu Iniciar e da barra de tarefas',
      'Na barra de cima, o ícone da <b>Biblioteca</b> fica junto dos outros',
      'Página de novidades mais simples e limpa',
    ],
    fix: [
      'O Google ainda abria na <b>versão antiga</b> em alguns computadores: o Liz agora se apresenta aos sites como um Firefox comum',
    ],
  },
  {
    v: '1.4.3', date: 'dezembro de 2026',
    summary: 'Correções: o Google volta a abrir na versão normal, e a barra lateral não some mais ao arrastar a borda.',
    new: [],
    better: [],
    fix: [
      'O Google abria na <b>versão antiga e simples</b>, com o Google Imagens espremido e as opções da pesquisa sumindo',
      'Arrastar a borda da barra lateral para a esquerda fazia a <b>barra sumir</b> de vez',
    ],
  },
  {
    v: '1.4.2', date: 'dezembro de 2026',
    summary: 'Espaços e pastas ainda mais parecidos com os do Zen: criar espaço na barra lateral, menu completo do espaço, pastas novas e arrastar abas para pastas fechadas.',
    new: [
      '<b>Criar um espaço</b> como no Zen: o painel ocupa a barra lateral, com nome, cor, perfil e tema',
      '<b>Bolinhas dos espaços</b> no rodapé, entre a Biblioteca e o "+"',
      'Menu do espaço como o do Zen: <b>Definir perfil</b>, <b>Compartilhar espaço</b>, <b>Regras de direcionamento</b> e <b>Nova pasta</b>',
      'Botão <b>⋯</b> no nome da pasta, com <b>Excluir pasta</b> e o resto do menu',
    ],
    better: [
      '<b>Pastas com o visual do Zen</b>: ícone de contorno maior, na cor do espaço',
      'Arraste uma aba para uma <b>pasta fechada</b> e ela entra sem precisar abrir a pasta',
      'Abas novas vão <b>para baixo</b>, abaixo de "Nova aba", e as pastas ficam em cima, como no Zen',
      'A pasta abre e fecha clicando em <b>qualquer lugar da linha</b>',
      'O cabeçalho do espaço mostra a <b>setinha</b> e o ⋯ ao passar o mouse',
      'Pasta vazia fica <b>fechada</b>, e Nova pasta nasce vazia, sem abrir aba junto',
      'Modo compacto: sem nenhuma aba, ou com um menu aberto, a <b>barra lateral fica aberta</b>',
    ],
    fix: [
      'Não dava para excluir o espaço quando só havia um',
      'O botão ⋯ do espaço não fechava o menu ao clicar de novo',
      'O botão direito recolhia a barra lateral no modo compacto',
      'A pasta arrastada ficava longe do mouse',
    ],
  },
  {
    v: '1.4.1', date: 'dezembro de 2026',
    summary: 'Pastas e espaços funcionando como no Zen: pasta vazia não some mais, e o espaço Novidades foi embora.',
    new: [],
    better: ['<b>Pastas como as do Zen</b>: fechar a última aba não apaga a pasta, ela fica esperando a próxima aba', 'As novidades abrem como <b>uma aba comum</b> no espaço em que você está'],
    fix: ['As pastas sumiam quando a última aba delas era fechada', 'Dava para ficar preso no espaço Novidades, com as suas abas escondidas'],
  },
  {
    v: '1.4.0', date: 'dezembro de 2026',
    summary: 'O Liz agora fala 41 idiomas, e a barra de abas horizontal ficou mais arrumada.',
    new: ['<b>41 idiomas</b>, os mesmos do Zen: troque em Configurações › Idiomas (o padrão continua português do Brasil)'],
    better: ['Abas na horizontal: <b>conta, extensões e menu</b> foram para a fileira das abas, ao lado da Biblioteca', '<b>Mais nenhuma raposa</b>: o cubo do Liz no lugar das ilustrações do histórico, da conta e das extensões', '<b>Menos trabalho em segundo plano</b>: IA local, fotos das prévias de aba e sugestões patrocinadas desligadas', 'O cubo desta página gira <b>por camadas</b>, como um cubo mágico de verdade, e volta a se resolver'],
    fix: ['Abas na horizontal: clicar na Biblioteca travava e redimensionava a janela', 'Abas na horizontal: o botão da conta voltava para a barra de endereço'],
  },
  {
    v: '1.3.9', date: 'dezembro de 2026',
    summary: 'As novidades abrem no espaço em que você está, e os Essenciais mostram o ícone de cada site desde a abertura.',
    new: [],
    better: ['Depois de atualizar, as novidades abrem no seu espaço atual, sem esconder as suas abas'],
    fix: [
      'Ao atualizar, o Liz pulava para o espaço Novidades e parecia que as abas tinham fechado',
      'Várias abas de novidades se acumulavam a cada atualização',
      'Os Essenciais (Discord, GitHub, Google…) mostravam só a letra do site até você abrir cada um',
    ],
  },
  {
    v: '1.3.7', date: 'dezembro de 2026',
    summary: 'Cinza e Preto entre as cores do Liz, que agora também podem ser escolhidas nas Configurações.',
    new: [
      '<b>Cores Cinza e Preto</b> na introdução e no menu do espaço (o cinza azulado de antes virou Prata)',
      '<b>Cor do Liz em Configurações › Aparência</b>: a cor escolhida pinta todos os espaços',
    ],
    better: [],
    fix: [],
  },
  {
    v: '1.3.6', date: 'dezembro de 2026',
    summary: 'Esta página foi refeita: abertura animada depois de atualizar, demonstrações vivas de cada novidade e o histórico organizado por versão.',
    new: [
      '<b>Abertura animada</b>: depois de atualizar, o cubo se monta, gira e mostra a versão nova antes das novidades',
      '<b>Demonstrações</b>: cada destaque tem uma animação curta mostrando como funciona',
      '<b>Histórico por versão</b>: escolha a versão na barra e veja o que veio de novo, o que melhorou e o que foi corrigido',
    ],
    better: ['A página acompanha o tema claro ou escuro do Liz', 'As animações aparecem mesmo com os efeitos de animação do Windows desligados'],
    fix: [],
  },
  {
    v: '1.3.5', date: 'dezembro de 2026',
    summary: 'O aviso de versão nova ficou no canto inferior direito, e as novidades abrem sozinhas depois de atualizar.',
    new: ['<b>Aviso no canto</b>: quando sai uma versão nova aparece um cartão no canto inferior direito com “Reiniciar e atualizar” e “Ver novidades”'],
    better: ['Os avisos do Liz (como “endereço copiado”) usam o mesmo cartão do canto, nas abas verticais e horizontais'],
    fix: ['As novidades não abriam depois de atualizar quando a pasta Liz Browser Updates já existia'],
  },
  {
    v: '1.3.4', date: 'dezembro de 2026',
    summary: 'Introdução na primeira abertura, com o cubo girando como um cubo mágico.',
    new: [
      '<b>Introdução</b>: escolha o tema, a cor dos espaços, abas na vertical ou na horizontal e o ícone do navegador',
      'Para ver de novo: menu do cubo › <b>Ver introdução</b>',
    ],
    better: ['O tema escolhido na introdução muda o navegador na hora, sem reiniciar'],
    fix: ['A introdução não aparecia em quem instalava o Liz pela primeira vez'],
  },
  {
    v: '1.3.3', date: 'dezembro de 2026',
    summary: 'Ícones do Liz, nenhuma logo do Firefox e a barra de abas horizontal numa fileira só.',
    new: [
      '<b>Ícones do navegador</b> em Configurações › Aparência › Mais ícones: Cubo, Cubo LGBTQIAPN+, Sapinho, Gatinho e Cachorrinho',
      'O ícone escolhido vale para a janela, a barra de tarefas e o atalho',
    ],
    better: [
      'O cubo do Liz no lugar de todas as logos e ilustrações do Firefox',
      'Abas na horizontal: todos os botões numa fileira só, como nos outros navegadores',
    ],
    fix: [],
  },
  {
    v: '1.3', date: 'dezembro de 2026',
    summary: 'Windows e Linux, releases automáticas e vários recursos do Zen.',
    new: [
      '<b>Espiada</b>: Alt+clique num link abre a página num cartão por cima da atual',
      '<b>Renomear abas</b>: clique duas vezes no nome da aba',
      '<b>Controle de mídia</b> no pé da barra lateral quando outra aba está tocando',
      '<b>Atalhos do Zen</b>: Ctrl+Shift+C copia o endereço, Ctrl+Alt+Q/E troca de espaço, Ctrl+Alt+C modo compacto',
      'Botão direito num Essencial › <b>Voltar ao endereço fixado</b>',
    ],
    better: ['O Liz agora compila para Linux, e as atualizações vêm do GitHub'],
    fix: ['O último espaço não some mais', 'A Biblioteca fecha direito no modo compacto'],
  },
  {
    v: '1.2', date: 'dezembro de 2026',
    summary: 'Barra lateral no estilo do Zen.',
    new: ['Menu ⋯ na barra lateral', '<b>Modo compacto</b>', 'Botões copiar endereço e painel do site na barra de endereço', 'Menu do espaço novo'],
    better: ['“Limpar” fica acima de Nova aba'],
    fix: [],
  },
  {
    v: '1.1.x', date: 'dezembro de 2026',
    summary: 'Ajustes depois da 1.1.',
    new: ['Botão direito na barra lateral: Nova pasta e Novo espaço (1.1.6)', 'A setinha do espaço esconde e mostra as pastas dele (1.1.6)'],
    better: [
      'A barra do topo aparece suavemente quando o mouse chega ao topo (1.1.7)',
      'A foto da conta fica ao lado dos botões da janela (1.1.4)',
      'Minimizar, maximizar e fechar sempre visíveis ou só ao passar o mouse (1.1.3)',
      'Abas em repouso ficam com ícone e nome apagados, com transição suave (1.1.1 e 1.1.2)',
    ],
    fix: ['As atualizações limpam o cache de inicialização para as mudanças aparecerem logo (1.1.5)'],
  },
  {
    v: '1.1', date: 'dezembro de 2026',
    summary: 'Conta, paleta de comandos e atualizações automáticas.',
    new: [
      '<b>Sua conta na barra lateral</b>: entre uma vez e o Liz sincroniza favoritos, senhas, histórico e abas',
      '<b>Paleta de comandos</b> no Ctrl+T: pesquise, abra endereços, pule para abas, favoritos e ações do Liz',
      '<b>Pôr aba em repouso</b> com o botão “−” para liberar memória',
      '<b>Atualizações automáticas</b>: o Liz instala sem mostrar janela e reabre com as mesmas abas',
    ],
    better: [], fix: [],
  },
  {
    v: '1.0', date: 'dezembro de 2026',
    summary: 'Primeira versão do Liz com o motor Gecko (Firefox).',
    new: ['<b>Espaços</b> como no Zen, cada um com suas abas e pastas', '<b>Essenciais</b> no topo, iguais em todos os espaços', '<b>Pastas</b> que se movem entre espaços', 'Menu do cubo e visual roxo'],
    better: ['Menos processos e abas paradas descarregadas para gastar menos memória', 'Sem telemetria, estudos ou anúncios'],
    fix: [],
  },
];

// destaques com demonstracao (demo: corner, notes, intro, icons, nofox, horiz, page, ou px:<icone>)
const SPOT = [
  { v: '1.4.0', demo: 'px:spark', title: '41 idiomas', text: 'Português, inglês, espanhol, francês, alemão, japonês, chinês e mais. Configurações › Idiomas.' },
  { v: '1.3.7', demo: 'colors', title: 'Cinza e Preto', text: 'Duas cores novas para o Liz, na introdução, no menu do espaço e em Configurações › Aparência › Cor do Liz.' },
  { v: '1.3.6', demo: 'page', title: 'Novidades com cara nova', text: 'Depois de atualizar, o cubo se monta e mostra a versão nova. Aqui embaixo, cada novidade ganhou uma demonstração animada.' },
  { v: '1.3.5', demo: 'corner', title: 'Aviso no canto', text: 'Versão nova? Um cartão aparece no canto inferior direito. Um clique em “Reiniciar e atualizar” e pronto.' },
  { v: '1.3.5', demo: 'notes', title: 'Novidades abrem sozinhas', text: 'Quando o Liz reinicia numa versão nova, esta página abre no espaço Novidades.' },
  { v: '1.3.4', demo: 'intro', title: 'Introdução', text: 'Tema, cor, abas na vertical ou horizontal e ícone, logo na primeira abertura. Menu do cubo › Ver introdução.' },
  { v: '1.3.3', demo: 'icons', title: 'Ícones do Liz', text: 'Cubo LGBTQIAPN+, Sapinho, Gatinho e Cachorrinho em Configurações › Aparência › Mais ícones.' },
  { v: '1.3.3', demo: 'nofox', title: 'Só o cubo', text: 'Nenhuma logo do Firefox: o cubo do Liz está em todos os cantos do navegador.' },
  { v: '1.3.3', demo: 'horiz', title: 'Abas horizontais numa fileira', text: 'Todos os botões da barra de abas lado a lado, como nos outros navegadores.' },
];

const FEATURES = [
  ['spaces', 'Espaços', 'Alt+1…9 ou Ctrl+Alt+← → para trocar; solte uma aba no quadradinho para mudá-la de espaço.'],
  ['star', 'Essenciais', 'Sites em blocos no topo, iguais em todos os espaços.'],
  ['folder', 'Pastas', 'Arraste para organizar; botão direito para mover entre espaços.'],
  ['window', 'Espiada', 'Alt+clique num link abre um cartão por cima da página.'],
  ['spark', 'Paleta de comandos', 'Ctrl+T: pesquisa, abas, favoritos, histórico e ações.'],
  ['layers', 'Tela dividida', 'Botão direito numa aba › Dividir.'],
  ['moon', 'Abas em repouso', 'O botão “−” libera a memória de uma aba.'],
  ['pip', 'Picture-in-picture', 'Vídeo flutuando por cima das outras janelas.'],
  ['box', 'Atualizações automáticas', 'Instala sem janela e reabre com as mesmas abas.'],
  ['check', 'Motor Gecko', 'Base do Firefox 161, extensões do addons.mozilla.org, sem telemetria.'],
];

// ================= utilidades =================
const $ = (s, r = document) => r.querySelector(s);
// o Windows com "efeitos de animacao" desligados liga o prefers-reduced-motion; esta pagina e justamente
// a apresentacao animada das novidades, entao as animacoes ficam sempre ligadas aqui.
const reduced = false;
// paginas chrome:// tem innerHTML filtrado (tira botoes, atributos...); o DOMParser monta sem filtro
const parser = new DOMParser();
const frag = (html) => { const f = document.createDocumentFragment(); for (const n of [...parser.parseFromString('<body>' + html.trim(), 'text/html').body.childNodes]) f.append(document.importNode(n, true)); return f; };
const h = (html) => frag(html).firstElementChild;
const CUR = RELEASES[0];

// icones em pixel (grade 12x12): o = cor do Liz, l = clara, w = branca
const PX = {
  update: ['.....oo.....','.....oo.....','.....oo.....','.....oo.....','..oooooooo..','...oooooo...','....oooo....','.....oo.....','............','l..........l','l..........l','llllllllllll'],
  spark:  ['.....o......','.....o......','....olo.....','..ooowoo....','....olo.....','.....o...o..','.....o..olo.','........owo.','.........o..','..o.........','.olo........','..o.........'],
  check:  ['............','..........oo','.........ooo','........ooo.','.......ooo..','.oo...ooo...','.ooo.ooo....','..ooooo.....','...ooo......','....o.......','............','............'],
  folder: ['............','.oooo.......','.ollooooooo.','.ollllllllo.','.oooooooooo.','.ollllllllo.','.ollllllllo.','.ollllllllo.','.ollllllllo.','.oooooooooo.','............','............'],
  window: ['oooooooooooo','owowowoooooo','oooooooooooo','ollllllllllo','looooolllllo','ollllllllllo','looooooooolo','ollllllllllo','loooooollllo','ollllllllllo','oooooooooooo','............'],
  spaces: ['ooooo..lllll','ooooo..lllll','ooooo..lllll','ooooo..lllll','ooooo..lllll','............','............','lllll..ooooo','lllll..ooooo','lllll..ooooo','lllll..ooooo','lllll..ooooo'],
  layers: ['.....oo.....','...oollloo..','.oollllllloo','..oollllloo.','....ooooo...','.oo.......oo','..oolllllo..','....ooooo...','.oo.......oo','..oolllllo..','....ooooo...','............'],
  moon:   ['....oooo....','..oolllo....','.ollllo.....','.olllo......','olllo.......','olllo.......','olllo....o..','.ollloo..o..','.ollllloooo.','..ooollllo..','....oooo....','............'],
  pip:    ['oooooooooooo','o..........o','o..........o','o..........o','o....ooooo.o','o....olllo.o','o....olllo.o','o....ooooo.o','o..........o','oooooooooooo','............','............'],
  star:   ['.....oo.....','....ollo....','....ollo....','oooollllloo.','.olllllllo..','..ollllllo..','..olloollo..','.ollo..ollo.','.oo......oo.','............','............','............'],
  box:    ['..oooooooo..','.ollllllllo.','oooooooooooo','ollllllllllo','ollloooollll','ollllllllllo','ollllllllllo','ollllllllllo','oooooooooooo','............','............','............'],
};
const PXC = { o: '#a855f7', l: '#c9a6f7', w: '#ffffff' };
// os mesmos desenhos dos icones do navegador (scripts/make-icons.py)
const PETS = {
  frog: [{ g: '#4ade80', l: '#bbf7d0', w: '#ffffff', k: '#111827', p: '#f9a8d4' }, ['................', '..gggg....gggg..', '.gwwwkg..gkwwwg.', '.gwwwkg..gkwwwg.', '.gggggggggggggg.', 'gggggggggggggggg', 'ggpggggggggggpgg', 'ggggkkkkkkkkgggg', '.gggggggggggggg.', '..gggggggggggg..', '..gllllllllllg..', '.ggllllllllllgg.', '.gggggggggggggg.', 'gg.gg......gg.gg', '................', '................']],
  cat: [{ o: '#fb923c', d: '#c2410c', p: '#f9a8d4', w: '#fff7ed', k: '#111827' }, ['................', '.o............o.', '.oo..........oo.', '.opo........opo.', '.oppooooooooppo.', '.oooodoooodoooo.', 'oooooooooooooooo', 'ooowkoooooowkooo', 'ooowkoooooowkooo', 'oooooooppooooooo', 'wwoooookkoooooww', 'ooooowwwwwwooooo', '.oooowwwwwwoooo.', '..oooooooooooo..', '................', '................']],
  dog: [{ b: '#c2803c', d: '#78350f', w: '#fef3c7', k: '#111827', p: '#f472b6' }, ['................', '..dd........dd..', '.dddbbbbbbbbddd.', '.ddbbbbbbbbbbdd.', '.ddbbbbbbbbbbdd.', '.ddbkbbbbbbkbdd.', '.ddbbbbbbbbbbdd.', '.dd.bbwwwwbb.dd.', '.dd.bwwkkwwb.dd.', '....bwwwwwwb....', '....bbwppwbb....', '.....bbppbb.....', '......bbbb......', '................', '................', '................']],
};
function pxSvg(grid, colors = PXC) {
  const n = grid.length; let r = '';
  grid.forEach((row, y) => [...row].forEach((ch, x) => { if (colors[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[ch]}"/>`; }));
  return `<svg class="px" viewBox="0 0 ${n} ${n}" xmlns="http://www.w3.org/2000/svg">${r}</svg>`;
}

// ================= cubo magico =================
const CUBE = ['#c48cff', '#a971ec', '#8f56da', '#a971ec', '#8f56da', '#753bc8', '#8f56da', '#753bc8', '#5b21b6'];
const PRIDE = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982', '#5bcefa', '#f5a9b8', '#ffffff'];
function makeCube(box, colors = CUBE, assemble = false) {
  box.textContent = '';
  const cur = colors.slice();
  const cells = cur.map((c, k) => {
    const i = document.createElement('i');
    i.style.left = (k % 3) * 35 + '%'; i.style.top = Math.floor(k / 3) * 35 + '%'; i.style.background = c;
    if (assemble) {
      const a = Math.random() * Math.PI * 2, d = 260 + Math.random() * 200;
      i.style.setProperty('--fx', Math.cos(a) * d + 'px'); i.style.setProperty('--fy', Math.sin(a) * d + 'px');
      i.style.setProperty('--fr', (Math.random() * 540 - 270) + 'deg');
      i.style.animationDelay = (k * 55) + 'ms';
    }
    box.append(i); return i;
  });
  if (assemble) { box.classList.add('assemble'); setTimeout(() => box.classList.remove('assemble'), 1500); }
  // gira uma camada como num cubo de verdade: a fileira (ou coluna) desliza uma casa e a peca
  // que sai por um lado entra pelo outro. m = [coluna?, indice, sentido +1/-1]
  let busy = false;
  const slide = ([col, n, d]) => new Promise((done) => {
    if (busy) { done(); return; }
    busy = true;
    const idx = [0, 1, 2].map((k) => (col ? k * 3 + n : n * 3 + k));
    const step = box.clientWidth * .35;
    const out = idx[d > 0 ? 2 : 0], at = (d > 0 ? -1 : 3) * 35 + '%';
    const ghost = document.createElement('i');
    ghost.style.left = col ? n * 35 + '%' : at; ghost.style.top = col ? at : n * 35 + '%'; ghost.style.background = cur[out];
    box.append(ghost); box.style.overflow = 'hidden';
    const tf = col ? `translateY(${d * step}px)` : `translateX(${d * step}px)`;
    const an = [...idx.map((i) => cells[i]), ghost].map((e) => e.animate([{ transform: 'none' }, { transform: tf }], { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }));
    an[0].finished.then(() => {
      const vals = idx.map((i) => cur[i]);
      idx.forEach((i, j) => { cur[i] = vals[(j - d + 3) % 3]; cells[i].style.background = cur[i]; });
      an.forEach((a) => a.cancel()); ghost.remove(); box.style.overflow = '';
      busy = false; done();
    }, () => { busy = false; done(); });
  });
  const randomMove = (last) => { let m; do m = [Math.random() < .5, Math.floor(Math.random() * 3), Math.random() < .5 ? 1 : -1]; while (last && last[0] === m[0] && last[1] === m[1]); return m; };
  const turn = () => slide(randomMove());
  return { cells, turn, slide, randomMove, box };
}
// embaralha algumas camadas, espera e desfaz na ordem contraria (o cubo volta resolvido), sem parar
function spinForever(cube, every, delay = 0) {
  if (reduced) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pause = every / 1800;
  (async () => {
    await wait(delay);
    for (;;) {
      if (document.hidden) { await wait(1000); continue; }
      const ms = [];
      for (let k = 0; k < 4; k++) ms.push(cube.randomMove(ms[ms.length - 1]));
      for (const m of ms) { await cube.slide(m); await wait(160 * pause); }
      await wait(900 * pause);
      for (const m of ms.reverse()) { await cube.slide([m[0], m[1], -m[2]]); await wait(160 * pause); }
      await wait(1700 * pause);
    }
  })();
}

// ================= particulas (confete em pixels e poeira) =================
const fx = $('#fx'), ctx = fx.getContext('2d');
let parts = [], running = false;
function fit() { fx.width = innerWidth * devicePixelRatio; fx.height = innerHeight * devicePixelRatio; }
fit(); addEventListener('resize', fit);
function burst(x, y, n = 90) {
  if (reduced) return;
  const cols = ['#c084fc', '#a855f7', '#ec4899', '#6366f1', '#e9d5ff', '#f9a8d4', '#fde68a'];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, g: .25, s: 4 + Math.random() * 6, c: cols[k % cols.length], r: Math.random() * 6, vr: Math.random() * .3 - .15, life: 1, fade: .008 + Math.random() * .01 });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function tick() {
  const d = devicePixelRatio;
  ctx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= p.fade;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); ctx.translate(p.x * d, p.y * d); ctx.rotate(p.r);
    ctx.fillStyle = p.c; ctx.fillRect(-p.s * d / 2, -p.s * d / 2, p.s * d, p.s * d); ctx.restore();
  }
  if (parts.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, fx.width, fx.height); }
}

// ================= pagina (1.4.5: no estilo "What's new") =================
spinForever(makeCube($('#brand-cube')), 2600, 1200);
// cubo decorativo no rodape, como o do Liz
CUBE.forEach((c, k) => { const i = document.createElement('i'); i.style.left = (k % 3) * 35 + '%'; i.style.top = Math.floor(k / 3) * 35 + '%'; i.style.opacity = .35 + (k % 4) * .18; $('#deco').append(i); });
function showRelease(r) {
  $('#ver').textContent = r.v;
  $('#date').textContent = r.date;
  $('#lede').textContent = r.summary;
  const list = [...r.new, ...r.better, ...r.fix];
  $('#items').replaceChildren(frag(list.map((t) => `<li>${t}</li>`).join('')));
  $('#full').href = 'https://liz-browser.github.io/patchnotes.html#v' + r.v;
  $('#older').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.textContent === r.v));
  document.title = 'Novidades do Liz Browser ' + r.v;
}
RELEASES.forEach((r) => {
  const b = h(`<button>${r.v}</button>`);
  b.addEventListener('click', () => { showRelease(r); scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#older').append(b);
});
$('#older-btn').addEventListener('click', () => $('#older').classList.toggle('open'));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 });

// ================= abertura (so quando acabou de atualizar) =================
const splash = $('#splash');
let started = false;
function startPage() {
  if (started) return; started = true;
  showRelease(CUR);
  io.observe($('#show'));
}
function playSplash() {
  if (reduced) { startPage(); return; }
  scrollTo(0, 0);
  document.body.classList.add('splashing');
  splash.hidden = false; splash.classList.remove('out');
  // reinicia as animacoes do texto e da barra
  splash.querySelectorAll('.label small, .skip, .bar').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  const ver = $('#splash-ver'); ver.textContent = '';
  [...CUR.v].forEach((ch, k) => ver.append(h(`<span style="animation-delay:${1.05 + k * .09}s">${ch}</span>`)));
  const cube = makeCube($('#splash-cube'), CUBE, true);
  const turns = [1400, 1900, 2400, 2900].map((t) => setTimeout(cube.turn, t));
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    turns.forEach(clearTimeout); clearTimeout(auto);
    const r = $('#splash-cube').getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 140);
    splash.classList.add('out');
    document.body.classList.remove('splashing');
    setTimeout(() => { splash.hidden = true; }, 800);
    startPage();
  };
  const auto = setTimeout(finish, 3800);
  splash.onclick = finish;
  addEventListener('keydown', finish, { once: true });
}
$('#replay').addEventListener('click', () => { started = true; playSplash(); });
addEventListener('hashchange', () => { if (location.hash === '#atualizado') playSplash(); });

if (location.hash === '#atualizado') playSplash(); else startPage();
