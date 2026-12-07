// ---------- icones em pixel (grade 12x12): o = cor do Liz, l = clara, w = branca
const PX = {
  update: ['.....oo.....','.....oo.....','.....oo.....','.....oo.....','..oooooooo..','...oooooo...','....oooo....','.....oo.....','............','l..........l','l..........l','llllllllllll'],
  spark:  ['.....o......','.....o......','....olo.....','..ooowoo....','....olo.....','.....o...o..','.....o..olo.','........owo.','.........o..','..o.........','.olo........','..o.........'],
  palette:['...oooooo...','..olllllloo.','.olwlllllllo','olllllwllllo','olwllllllloo','ollllllllo..','olllwllllllo','.ollllllllo.','..oolllllo..','....ooooo...','............','............'],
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
const css = getComputedStyle(document.documentElement);
const C = { o: css.getPropertyValue('--accent').trim() || '#a855f7', l: '#c9a6f7', w: '#ffffff' };
function pxSvg(name) {
  const g = PX[name]; if (!g) return '';
  let r = '';
  g.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${C[ch]}"/>`; }));
  return `<svg class="px" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg">${r}</svg>`;
}
document.querySelectorAll('[data-ico]').forEach((el) => el.insertAdjacentHTML('afterbegin', pxSvg(el.dataset.ico)));

// ---------- contagens (por area e no topo, contando de 0 ate o total)
const groups = [...document.querySelectorAll('.group')];
groups.forEach((g) => { const n = g.querySelectorAll('li').length; g.querySelector('small').textContent = n + (n === 1 ? ' item' : ' itens'); });
const newCount = [...document.querySelectorAll('.feat .fcard')].length + groups.slice(0, 2).reduce((a, g) => a + g.querySelectorAll('li').length, 0);
const counts = { total: newCount, areas: 6, fixes: document.querySelectorAll('[data-fixes] li').length };
document.querySelectorAll('[data-count]').forEach((el, k) => {
  const end = counts[el.dataset.count]; const t0 = performance.now() + 350 + k * 120;
  const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 900)); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
});

// ---------- cubo do topo: monta e depois gira fileiras como um cubo magico
const CUBE = ['#c48cff', '#a971ec', '#8f56da', '#a971ec', '#8f56da', '#753bc8', '#8f56da', '#753bc8', '#5b21b6'];
const cube = document.getElementById('cube');
const cells = CUBE.map((c, k) => { const i = document.createElement('i'); i.style.background = c; i.style.animationDelay = (Math.floor(k / 3) + k % 3) * 70 + 'ms'; cube.append(i); return i; });
let colors = CUBE.slice();
function turn() {
  const col = Math.random() < .5, n = Math.floor(Math.random() * 3), dir = Math.random() < .5 ? 1 : 2;
  const idx = [0, 1, 2].map((k) => (col ? k * 3 + n : n * 3 + k));
  const vals = idx.map((i) => colors[i]);
  idx.forEach((i, k) => {
    colors[i] = vals[(k + dir) % 3];
    const el = cells[i]; el.classList.remove('turn'); void el.offsetWidth; el.style.animationDelay = k * 60 + 'ms'; el.classList.add('turn');
    setTimeout(() => { el.style.background = colors[i]; }, 250 + k * 60);
  });
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => setInterval(turn, 1700), 1400);

// ---------- entrada dos blocos ao rolar
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

// brilho dos cartoes acompanha o mouse
document.querySelectorAll('.fcard').forEach((c) => c.addEventListener('mousemove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); }));

// menu fixo: marca a secao visivel
const links = [...document.querySelectorAll('nav a')];
const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
['destaques', 'motor', 'historico'].forEach((id) => so.observe(document.getElementById(id)));