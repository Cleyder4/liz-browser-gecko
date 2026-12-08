// Grava o video de demonstracao do Liz no build de teste (perfil de teste, nunca o do usuario).
// Troque __HWND__ pelo identificador da janela de teste e rode com /c/mozilla-source/rodar.sh. Saida: marketing/ (fora do git).
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "C:\\Users\\Cleyder\\Documents\\liz-gecko\\marketing\\";
let W = "https://pt.wikipedia.org/wiki/";
let mkc = (wd, ht) => { let c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas"); c.width = wd; c.height = ht; return c; };
let H = mkc(1920, 1080), V = mkc(1080, 1920), hx = H.getContext("2d"), vx = V.getContext("2d");
let wg = window.browsingContext.currentWindowGlobal;
// cubo do Liz como imagem
let cubeImg = new Image();
cubeImg.src = L.cubeSvg(L.CUBE);
await new Promise(r => { cubeImg.onload = r; cubeImg.onerror = r; setTimeout(r, 1500); });
let st = { cap: null, sub: "", capT: 0, card: null, cardT: 0 };
let cap = (t, s = "") => { st.cap = t; st.sub = s; st.capT = performance.now(); };
let FONT = '"Segoe UI Variable Display","Segoe UI",sans-serif';
let ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
let bgGrad = (x, wd, ht) => { let g = x.createLinearGradient(0, 0, wd, ht); g.addColorStop(0, "#2a1250"); g.addColorStop(1, "#6d28d9"); x.fillStyle = g; x.fillRect(0, 0, wd, ht); };
function wrapText(x, text, cx, y, maxW, lh) {
  let words = text.split(" "), line = "", lines = [];
  for (let wd of words) { let t = line ? line + " " + wd : wd; if (x.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t; }
  lines.push(line); lines.forEach((l, i) => x.fillText(l, cx, y + i * lh)); return lines.length;
}
function drawCard(x, wd, ht, now) {
  let c = st.card, k = ease((now - st.cardT) / 600);
  bgGrad(x, wd, ht);
  x.globalAlpha = k; x.textAlign = "center"; x.fillStyle = "#fff";
  let vert = ht > wd, s = vert ? 1 : 1;
  if (c.type === "logo") {
    let sz = vert ? 420 : 340;
    x.drawImage(cubeImg, wd / 2 - sz / 2, ht / 2 - sz / 2 - (vert ? 260 : 170) + (1 - k) * 40, sz, sz);
    x.font = `700 ${vert ? 120 : 110}px ${FONT}`; x.fillText(c.title, wd / 2, ht / 2 + (vert ? 140 : 110));
    x.font = `400 ${vert ? 50 : 46}px ${FONT}`; x.fillStyle = "#e9d5ff"; wrapText(x, c.sub, wd / 2, ht / 2 + (vert ? 240 : 190), wd - 140, vert ? 66 : 60);
  } else if (c.type === "mem") {
    x.font = `700 ${vert ? 84 : 80}px ${FONT}`; x.fillText(c.title, wd / 2, vert ? 520 : 200);
    x.font = `400 ${vert ? 40 : 36}px ${FONT}`; x.fillStyle = "#e9d5ff"; wrapText(x, c.sub, wd / 2, vert ? 600 : 260, wd - 140, 52);
    let rows = [["1 aba", 700, 1350], ["5 abas", 1315, 2145]], max = 2145;
    let x0 = vert ? 90 : 360, bw = vert ? wd - 180 : 1200, y = vert ? 780 : 360;
    for (let [lbl, liz, zen] of rows) {
      x.textAlign = "left"; x.fillStyle = "#fff"; x.font = `700 ${vert ? 54 : 46}px ${FONT}`;
      x.fillText(lbl + "  " + Math.round((liz / zen - 1) * 100) + "%", x0, y); y += vert ? 40 : 34;
      for (let [n, v, col] of [["Liz", liz, "#c084fc"], ["Zen", zen, "#94a3b8"]]) {
        let p = ease((now - st.cardT - 300) / 1400);
        x.fillStyle = "#ffffff22"; x.fillRect(x0, y, bw, vert ? 70 : 60);
        x.fillStyle = col; x.fillRect(x0, y, bw * v / max * p, vert ? 70 : 60);
        x.fillStyle = "#1e0b3a"; x.font = `700 ${vert ? 40 : 34}px ${FONT}`; x.fillText(n + "  " + Math.round(v * p).toLocaleString("pt-BR") + " MB", x0 + 20, y + (vert ? 49 : 42));
        y += vert ? 90 : 78;
      }
      y += vert ? 90 : 60;
    }
    x.textAlign = "center";
  } else if (c.type === "end") {
    let sz = vert ? 300 : 230;
    x.drawImage(cubeImg, wd / 2 - sz / 2, vert ? 420 : 150, sz, sz);
    x.font = `700 ${vert ? 100 : 96}px ${FONT}`; x.fillText("Liz Browser", wd / 2, vert ? 900 : 520);
    x.font = `400 ${vert ? 46 : 44}px ${FONT}`; x.fillStyle = "#e9d5ff";
    wrapText(x, "Grátis, código aberto e sem telemetria. Windows e Linux.", wd / 2, vert ? 1000 : 600, wd - 140, 62);
    x.fillStyle = "#fff"; x.font = `700 ${vert ? 60 : 58}px ${FONT}`; x.fillText("liz-browser.github.io", wd / 2, vert ? 1200 : 760);
  }
  x.globalAlpha = 1;
}
function drawCapH(now) {
  if (!st.cap) return;
  let k = ease((now - st.capT) / 350);
  hx.globalAlpha = k; hx.font = `700 52px ${FONT}`;
  let tw = hx.measureText(st.cap).width; hx.font = `400 34px ${FONT}`; let sw = st.sub ? hx.measureText(st.sub).width : 0;
  let bw = Math.max(tw, sw) + 80, bh = st.sub ? 150 : 100, bx = (1920 - bw) / 2, by = 1080 - bh - 50 + (1 - k) * 20;
  hx.fillStyle = "rgba(20,8,40,0.88)"; hx.beginPath(); hx.roundRect(bx, by, bw, bh, 28); hx.fill();
  hx.textAlign = "center"; hx.fillStyle = "#fff"; hx.font = `700 52px ${FONT}`; hx.fillText(st.cap, 960, by + 66);
  if (st.sub) { hx.fillStyle = "#e9d5ff"; hx.font = `400 34px ${FONT}`; hx.fillText(st.sub, 960, by + 118); }
  hx.globalAlpha = 1;
}
let bgV = null;
function drawV(frame, now) {
  if (!bgV) { bgV = mkc(1080, 1920); bgGrad(bgV.getContext("2d"), 1080, 1920); }
  vx.drawImage(bgV, 0, 0);
  // print do navegador no meio, recortado na parte da esquerda (barra lateral + inicio da pagina) para caber melhor
  let fw = frame.width, fh = frame.height;
  let crop = Math.round(fw * (st.wide ? 0.6 : 0.45)), sx = 0;
  let dw = 1080, dh = Math.round(fh * dw / crop), dy = 1920 / 2 - dh / 2 + 60;
  vx.save(); vx.beginPath(); vx.roundRect(0, dy, dw, dh, 0); vx.clip();
  vx.drawImage(frame, sx, 0, crop, fh, 0, dy, dw, dh); vx.restore();
  if (st.cap) {
    let k = ease((now - st.capT) / 350);
    vx.globalAlpha = k; vx.textAlign = "center"; vx.fillStyle = "#fff"; vx.font = `700 76px ${FONT}`;
    let n = wrapText(vx, st.cap, 540, dy - 230 + (1 - k) * 20, 980, 90);
    if (st.sub) { vx.fillStyle = "#e9d5ff"; vx.font = `400 44px ${FONT}`; wrapText(vx, st.sub, 540, dy + dh + 110, 960, 58); }
    vx.globalAlpha = 1;
  }
}
let frameC = mkc(1920, 1080), fx = frameC.getContext("2d");
let ws = await navigator.mediaDevices.getUserMedia({ video: { mediaSource: "window", deviceId: { exact: "__HWND__" }, frameRate: 30 } });
let raw = new MediaRecorder(ws, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 25e6 }), rawCh = [];
raw.ondataavailable = e => rawCh.push(e.data);
await w(500);
let T0 = performance.now(), now0 = () => performance.now() - T0, tl = [];
raw.start(1000);
let setCard = c => tl.push({ at: now0(), card: c });
cap = (t, s = "") => tl.push({ at: now0(), cap: t, sub: s, wide: !!st.wide });
let marks = [];
let mark = x => marks.push(x + "@" + Math.round(now0() / 100) / 10);
// ---------- cenas ----------
let sel = pred => { let t = gBrowser.tabs.find(pred); if (t) gBrowser.selectedTab = t; return t; };
let byLabel = s => t => !t.pinned && t.label.startsWith(s);
let grp = n => gBrowser.tabGroups.find(g => g.label === n);
let wheel = async (dy, n = 1) => { for (let i = 0; i < n; i++) { window.windowUtils.sendWheelEvent(1000, 500, 0, dy, 0, WheelEvent.DOM_DELTA_PIXEL, 0, 0, 0, 0); await w(120); } };
mark("logo");
setCard({ type: "logo", title: "Liz Browser", sub: "O navegador com o jeito do Zen, feito sobre o Firefox" });
await w(3200);
mark("site");
sel(byLabel("Liz")); cap("Barra lateral como no Zen", "Essenciais, espaços e pastas sempre à mão");
await w(3000);
mark("spaces");
cap("Espaços para cada parte da vida", "Pessoal, Trabalho, Estudos... cada um com a sua cor");
await w(900); L.stepSpace(1); await w(1800); L.stepSpace(1); await w(1800); L.stepSpace(1); await w(1300);
mark("folders");
sel(byLabel("Rio")); cap("Pastas como as do Zen", "Abrem, fecham e continuam lá mesmo vazias");
let gv = grp("Viagens"), gm = grp("Música");
await w(900); gv.collapsed = true; await w(900); gm.collapsed = true; await w(1000); gv.collapsed = false; await w(1000);
sel(byLabel("Lisboa")); await w(1400); gm.collapsed = false; await w(800);
mark("palette");
cap("Ctrl+T pesquisa tudo", "Abas abertas, histórico, favoritos e comandos");
L.openPalette("new"); await w(700);
for (let ch of "cubo") { L._pal.input.value += ch; L._pal.input.dispatchEvent(new Event("input")); await w(260); }
await w(1600); L.closePalette(); await w(200);
mark("glance");
sel(byLabel("Gato")); cap("Espiada", "Alt + clique abre o link num cartão por cima da página");
await w(1000); L.openGlance(W + "Leão").catch(() => {}); await w(3200); L.closeGlance?.(); await w(600);
mark("compact");
sel(byLabel("Rio")); cap("Modo compacto", "Só a página. A barra volta quando você precisa");
await w(700); L.toggleCompact(); await w(2600); L.toggleCompact(); await w(900);
mark("horizontal");
st.wide = true; cap("Abas na horizontal", "Coisa que o Zen não tem");
Services.prefs.setBoolPref("sidebar.verticalTabs", false); await w(3600);
Services.prefs.setBoolPref("sidebar.verticalTabs", true); st.wide = false; await w(900);
mark("notes");
cap("Novidades a cada versão", "Atualiza sozinho e mostra o que mudou");
let nt = gBrowser.addTrustedTab(L.NOTES_URL + "#atualizado", { inBackground: false }); L.setSpace(nt, L.activeSpaceId);
await w(4800);
mark("mem");
setCard({ type: "mem", title: "Menos memória que o Zen", sub: "Medido no mesmo PC, com as mesmas páginas" });
await w(4200);
setCard({ type: "end" }); mark("end");
await w(3500);
let END = now0();
let stop = r => new Promise(res => { r.onstop = res; r.stop(); });
await stop(raw); ws.getTracks().forEach(t => t.stop());
gBrowser.removeTab(nt);
let rawBlob = new Blob(rawCh, { type: "video/webm" });
// ---------- montagem: uma passada para cada formato ----------
let B = String.fromCharCode(92), OUTP = "C:/Users/Cleyder/Documents/liz-gecko/marketing/".replaceAll("/", B);
async function compose(canvas, name, vert) {
  let x = canvas.getContext("2d");
  canvas.style.cssText = "position:fixed;left:-5000px;top:0"; document.documentElement.append(canvas);
  let vid = document.createElementNS("http://www.w3.org/1999/xhtml", "video"); vid.muted = true; vid.src = URL.createObjectURL(rawBlob);
  await new Promise(r => { vid.oncanplay = r; setTimeout(r, 4000); });
  let s = canvas.captureStream(0), rec = new MediaRecorder(s, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 12e6 }), ch = [];
  rec.ondataavailable = e => ch.push(e.data);
  rec.start(1000); await vid.play();
  let P0 = performance.now(), n = 0, late = 0;
  while (performance.now() - P0 < END) {
    let t = performance.now() - P0, now = performance.now();
    let ev = null, lc = null; for (let e of tl) { if (e.at <= t) { ev = e; if (e.cap) lc = e; } }
    if (ev && ev.card) { st.card = ev.card; st.cardT = now - (t - ev.at); drawCard(x, canvas.width, canvas.height, now); }
    else {
      st.card = null;
      fx.drawImage(vid, 0, 0, vid.videoWidth, vid.videoHeight, 0, 0, 1920, 1080);
      if (lc) { st.cap = lc.cap; st.sub = lc.sub; st.wide = lc.wide; st.capT = now - (t - lc.at); } else st.cap = null;
      if (vert) drawV(frameC, now); else { hx.drawImage(frameC, 0, 0); drawCapH(now); }
    }
    s.requestFrame(); n++;
    let d = P0 + n * 1000 / 30 - performance.now(); if (d > 0) await w(d); else { late++; await w(0); }
  }
  vid.pause(); await stop(rec); canvas.remove();
  let b = new Blob(ch, { type: "video/webm" }); await IOUtils.write(OUTP + name, new Uint8Array(await b.arrayBuffer()));
  return name + " frames=" + n + " late=" + late + " fps=" + Math.round(n / (END / 1000)) + " size=" + b.size;
}
let r1 = await compose(H, "liz-demo-horizontal.webm", false);
let r2 = await compose(V, "liz-demo-vertical.webm", true);
await IOUtils.write(OUTP + "bruto.webm", new Uint8Array(await rawBlob.arrayBuffer()));
return [r1, r2, "raw=" + rawBlob.size, "secs=" + Math.round(END / 100) / 10, ...marks].join(" | ");
