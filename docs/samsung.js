// Samsung Internet com "Modo escuro" repinta as cores do site por cima (ignora color-scheme).
// Ele não escurece imagens de fundo, então lá as cores de fundo (cubo, botões, cartões) viram imagens com a mesma cor.
{
 if (/SamsungBrowser/i.test(navigator.userAgent) || /[?&]samsung=1/.test(location.search)) {
  const cache = new Map(), cv = document.createElement("canvas"); cv.width = cv.height = 4;
  const cx = cv.getContext("2d");
  const png = c => { if (!cache.has(c)) { cx.clearRect(0, 0, 4, 4); cx.fillStyle = c; cx.fillRect(0, 0, 4, 4); cache.set(c, 'url("' + cv.toDataURL() + '")'); } return cache.get(c); };
  const clear = c => !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c);
  const SKIP = new Set(["SCRIPT","STYLE","NOSCRIPT","CANVAS","IMG","INPUT","TEXTAREA","HTML","BODY"]);
  const paint = el => {
   if (el.nodeType !== 1 || SKIP.has(el.tagName) || el instanceof SVGElement) return;
   const cs = getComputedStyle(el), c = cs.backgroundColor;
   if (clear(c) || el.dataset.sbg === c) return;
   const img = cs.backgroundImage, own = img && img !== "none" && !img.includes("image/png") ? img + "," : "";
   el.style.backgroundImage = own + png(c);
   if (!own) el.style.backgroundSize = "100% 100%";
   el.dataset.sbg = c;
  };
  const run = root => { if (root.nodeType !== 1) return; paint(root); root.querySelectorAll("*").forEach(paint); };
  const start = () => {
   run(document.body);
   new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(run))).observe(document.body, {childList: true, subtree: true});
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
 }
}
