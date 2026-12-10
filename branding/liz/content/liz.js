/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Liz Browser (Gecko): funcoes do Liz por cima das abas verticais do Firefox.
 *
 *  - Essenciais: abas fixadas, em blocos 3x3 no topo, iguais em todos os espacos
 *    (Discord, GitHub e Google na primeira vez).
 *  - Espacos: cada aba pertence a um espaco; trocar de espaco esconde as outras abas.
 *    O cabecalho mostra o nome do espaco (como o "Space" do Zen) com seta e menu "...".
 *  - Pastas: grupos de abas do Firefox com cara de pasta (icone em pixel, animacao ao abrir),
 *    que podem ser arrastadas e movidas para outro espaco pelo botao direito.
 *  - Pagina de novidades: abre numa aba normal do espaco atual depois de atualizar.
 *  - Menu do Liz (cubo 3x3) com a escolha do icone, inclusive o cubo LGBTQIAPN+.
 *
 * Carregado por browser-main.js em cada janela do navegador. Cada parte roda isolada:
 * se uma falhar, o resto do navegador continua funcionando.
 */

/* global gBrowser, gBrowserInit, SessionStore, Services, PrivateBrowsingUtils, openPreferences, MozXULElement */

var LizBrowser = {
  VERSION: "1.4.4",
  NOTES_URL: "chrome://branding/content/liz-notes.html",
  UPDATES_FOLDER: "Liz Browser Updates",
  // [titulo, endereco, cor do icone provisorio] (o icone de verdade aparece quando a aba carrega)
  ESSENTIALS: [
    ["Discord", "https://discord.com/app", "#5865f2"],
    ["GitHub", "https://github.com/", "#24292f"],
    ["Google", "https://www.google.com/", "#4285f4"],
  ],
  DEFAULT_SPACES: [
    { id: "espaco", name: "Espaço", color: "#a855f7" },
  ],
  SPACE_COLORS: ["#a855f7", "#ec4899", "#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#14b8a6", "#94a3b8", "#71717a", "#0a0a0a"],
  CUBE: ["#c48cff", "#a971ec", "#8f56da", "#a971ec", "#8f56da", "#753bc8", "#8f56da", "#753bc8", "#5b21b6"],
  PRIDE: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982", "#5bcefa", "#f5a9b8", "#ffffff"],
  ICONS: {
    frog: {
      name: "Sapinho",
      colors: { g: "#4ade80", l: "#bbf7d0", w: "#ffffff", k: "#111827", p: "#f9a8d4" },
      px: ["................", "..gggg....gggg..", ".gwwwkg..gkwwwg.", ".gwwwkg..gkwwwg.", ".gggggggggggggg.", "gggggggggggggggg", "ggpggggggggggpgg", "ggggkkkkkkkkgggg", ".gggggggggggggg.", "..gggggggggggg..", "..gllllllllllg..", ".ggllllllllllgg.", ".gggggggggggggg.", "gg.gg......gg.gg", "................", "................"],
    },
    cat: {
      name: "Gatinho",
      colors: { o: "#fb923c", d: "#c2410c", p: "#f9a8d4", w: "#fff7ed", k: "#111827" },
      px: ["................", ".o............o.", ".oo..........oo.", ".opo........opo.", ".oppooooooooppo.", ".oooodoooodoooo.", "oooooooooooooooo", "ooowkoooooowkooo", "ooowkoooooowkooo", "oooooooppooooooo", "wwoooookkoooooww", "ooooowwwwwwooooo", ".oooowwwwwwoooo.", "..oooooooooooo..", "................", "................"],
    },
    dog: {
      name: "Cachorrinho",
      colors: { b: "#c2803c", d: "#78350f", w: "#fef3c7", k: "#111827", p: "#f472b6" },
      px: ["................", "..dd........dd..", ".dddbbbbbbbbddd.", ".ddbbbbbbbbbbdd.", ".ddbbbbbbbbbbdd.", ".ddbkbbbbbbkbdd.", ".ddbbbbbbbbbbdd.", ".dd.bbwwwwbb.dd.", ".dd.bwwkkwwb.dd.", "....bwwwwwwb....", "....bbwppwbb....", ".....bbppbb.....", "......bbbb......", "................", "................", "................"],
    },
  },
  LOGO_CHOICES: [["cube", "Cubo"], ["pride", "Cubo LGBTQIAPN+"], ["frog", "Sapinho"], ["cat", "Gatinho"], ["dog", "Cachorrinho"]],

  _ready: false,

  // ------------------------------------------------------------------ utilidades
  svgUrl(svg) {
    return "data:image/svg+xml," + encodeURIComponent(svg);
  },
  cubeSvg(colors) {
    return this.svgUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        colors
          .map((c, k) => `<rect x="${2 + (k % 3) * 21}" y="${2 + Math.floor(k / 3) * 21}" width="18" height="18" rx="4" fill="${c}"/>`)
          .join("") +
        "</svg>"
    );
  },
  pixelSvg(px, colors, size = 16) {
    let r = "";
    px.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (colors[ch]) {
          r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[ch]}"/>`;
        }
      })
    );
    return this.svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${r}</svg>`);
  },
  logoUrl(name) {
    if (name === "pride") {
      return this.cubeSvg(this.PRIDE);
    }
    let ic = this.ICONS[name];
    return ic ? this.pixelSvg(ic.px, ic.colors) : this.cubeSvg(this.CUBE);
  },
  // icones em pixel (grade 12x12) usados no lugar de emojis
  PX: {
    folder: ["............", ".oooo.......", "oooooo......", "oooooooooooo", "ollllllllllo", "ollllllllllo", "ollllllllllo", "ollllllllllo", "ollllllllllo", "oooooooooooo", "............", "............"],
    folderOpen: ["............", ".oooo.......", "oooooo......", "oooooooooooo", "o...........", "o.llllllllll", "o.lllllllll.", "olllllllll..", "olllllllll..", "oooooooooo..", "............", "............"],
    plus: ["............", ".....oo.....", ".....oo.....", ".....oo.....", ".....oo.....", ".oooooooooo.", ".oooooooooo.", ".....oo.....", ".....oo.....", ".....oo.....", ".....oo.....", "............"],
    dots: ["............", "............", "............", "............", "............", ".oo..oo..oo.", ".oo..oo..oo.", "............", "............", "............", "............", "............"],
    chev: ["............", "............", "...o........", "...oo.......", "....oo......", ".....oo.....", ".....oo.....", "....oo......", "...oo.......", "...o........", "............", "............"],
    spark: ["............", ".....o......", ".....o......", "....ooo.....", ".ooooooooo..", "....ooo.....", ".....o......", ".....o......", "..........o.", ".........ooo", "..........o.", "............"],
  },
  pxIcon(name, color = "#c084fc", light = "#7c3aed") {
    return this.pixelSvg(this.PX[name], { o: color, l: light }, 12);
  },

  el(tag, attrs = {}, ...kids) {
    let e = tag.startsWith("html:")
      ? document.createElementNS("http://www.w3.org/1999/xhtml", tag.slice(5))
      : document.createXULElement(tag);
    for (let [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) {
        continue;
      }
      if (k.startsWith("on")) {
        e.addEventListener(k.slice(2), v);
      } else if (k === "text") {
        e.textContent = v;
      } else {
        e.setAttribute(k, v === true ? "" : v);
      }
    }
    for (let k of kids.flat()) {
      if (k) {
        e.append(k);
      }
    }
    return e;
  },

  safe(name, fn) {
    try {
      return fn();
    } catch (e) {
      console.error(`Liz: falha em ${name}`, e);
      return undefined;
    }
  },

  // ------------------------------------------------------------------ espacos
  get spaces() {
    let list = [];
    try {
      list = JSON.parse(Services.prefs.getStringPref("liz.spaces", "") || "[]");
    } catch (e) {}
    if (!Array.isArray(list)) {
      list = [];
    }
    // 1.3: sempre existe pelo menos um espaco normal (antes dava para excluir o ultimo e sobrar so o "Novidades")
    if (!list.some(s => s && s.id !== "novidades")) {
      list = [...this.DEFAULT_SPACES.map(s => ({ ...s })), ...list.filter(s => s?.id === "novidades")];
      this.spaces = list;
    }
    return list;
  },
  set spaces(list) {
    Services.prefs.setStringPref("liz.spaces", JSON.stringify(list));
  },
  get activeSpaceId() {
    let id = this._activeSpace || Services.prefs.getStringPref("liz.activeSpace", "");
    let list = this.spaces;
    return list.some(s => s.id === id) ? id : list[0].id;
  },
  get activeSpace() {
    return this.spaces.find(s => s.id === this.activeSpaceId);
  },
  spaceOf(tab) {
    if (tab.pinned) {
      return null; // essenciais aparecem em todos os espacos
    }
    let id = tab.getAttribute("liz-space");
    if (!id) {
      id = this.safe("getCustomTabValue", () => SessionStore.getCustomTabValue(tab, "liz-space")) || "";
      if (!id || !this.spaces.some(s => s.id === id)) {
        id = this.activeSpaceId;
        this.setSpace(tab, id);
      } else {
        tab.setAttribute("liz-space", id);
      }
    }
    return id;
  },
  setSpace(tab, id) {
    tab.setAttribute("liz-space", id);
    this.safe("setCustomTabValue", () => SessionStore.setCustomTabValue(tab, "liz-space", id));
  },
  newSpaceId() {
    return "s" + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  },

  switchSpace(id, { focus = true } = {}) {
    // clicou em outra bolinha com o painel "Criar um espaco" aberto: desiste do espaco novo
    if (this._spaceCreator && this._spaceCreatorFreshId && id !== this._spaceCreatorFreshId) {
      let fid = this._spaceCreatorFreshId;
      this._spaceCreatorFreshId = null;
      this._spaceCreatorCancel = null;
      this.closeSpaceCreator();
      setTimeout(() => this.spaces.some(x => x.id === fid) && this.deleteSpace(fid), 0);
    }
    let list = this.spaces;
    if (!list.some(s => s.id === id)) {
      return;
    }
    this._activeSpace = id;
    if (!PrivateBrowsingUtils.isWindowPrivate(window)) {
      Services.prefs.setStringPref("liz.activeSpace", id);
    }
    let tabs = gBrowser.tabs.filter(t => !t.pinned && !t.closing);
    let mine = tabs.filter(t => this.spaceOf(t) === id);
    // a aba ativa precisa estar no espaco novo antes de esconder as outras
    let sel = gBrowser.selectedTab;
    if (!sel.pinned && this.spaceOf(sel) !== id && focus) {
      let last = mine.filter(t => !t.group?.collapsed).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
      if (last) {
        gBrowser.selectedTab = last;
      } else {
        let t = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL, { inBackground: false });
        this.setSpace(t, id);
        mine.push(t);
      }
    }
    for (let t of tabs) {
      if (this.spaceOf(t) === id && !this.isFolderKeeper(t)) {
        gBrowser.showTab(t);
      } else {
        gBrowser.hideTab(t, "liz-space");
      }
    }
    this.refreshGroups();
    this.renderSpaceUI();
  },
  refreshGroups() {
    for (let g of gBrowser.tabGroups || []) {
      let other = g.tabs.length && g.tabs.every(t => !t.pinned && this.spaceOf(t) !== this.activeSpaceId);
      g.toggleAttribute("liz-other-space", !!other);
      g.classList.add("liz-folder");
      this.safe("folderMore", () => this.addFolderMoreButton(g));
    }
  },
  // 1.4.2: o botao "..." abre o menu e, clicado de novo, fecha. O clique fora ja fecha o menu antes de
  // chegar no botao, entao um menu que acabou de fechar nao reabre.
  toggleMenu(id, open) {
    let p = document.getElementById(id);
    if (!p) {
      return open();
    }
    if (!p._lizHideWatch) {
      p._lizHideWatch = true;
      p.addEventListener("popuphidden", e => e.target === p && (p._lizHiddenAt = performance.now()));
    }
    if (p.state === "open" || p.state === "showing") {
      p.hidePopup();
      return;
    }
    if (performance.now() - (p._lizHiddenAt || 0) < 300) {
      return;
    }
    open();
  },
  // 1.4.2: botao "..." no nome da pasta (como no Zen), com Excluir pasta e o resto do menu da pasta
  addFolderMoreButton(g) {
    let box = g.querySelector(".tab-group-label-container");
    if (!box || box.querySelector(".liz-folder-more")) {
      return;
    }
    let btn = this.el("html:button", { class: "liz-btn liz-folder-more", title: "Opções da pasta" },
      this.el("html:img", { src: this.pxIcon("dots", "#d8b4fe") }));
    for (let type of ["mousedown", "mouseup", "dragstart", "dblclick"]) {
      btn.addEventListener(type, e => e.stopPropagation());
    }
    btn.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleMenu("liz-folder-menu", () => this.openFolderMenu(g, e));
    });
    box.append(btn);
  },
  // 1.4.2: "Criar um espaco" como no Zen: um painel na propria barra lateral (nome, icone, tema,
  // Criar espaco / Cancelar) em vez da caixinha de texto do Windows
  addSpace() {
    this.closeSpaceCreator();
    let prevSpace = this.activeSpaceId;
    let list = this.spaces;
    let used = new Set(list.map(s => s.color));
    let color = this.SPACE_COLORS.find(c => !used.has(c)) || this.SPACE_COLORS[list.length % this.SPACE_COLORS.length];
    let names = { "#a855f7": "Roxo", "#ec4899": "Rosa", "#3b82f6": "Azul", "#22c55e": "Verde", "#f59e0b": "Amarelo", "#ef4444": "Vermelho", "#14b8a6": "Turquesa", "#94a3b8": "Prata", "#71717a": "Cinza", "#0a0a0a": "Preto" };
    let icon = this.el("html:button", { class: "liz-sc-icon", title: "Escolher a cor do espaço" });
    let input = this.el("html:input", { class: "liz-sc-name", placeholder: "Nome do espaço", spellcheck: "false", autocomplete: "off", maxlength: "40" });
    let create = this.el("html:button", { class: "liz-sc-create", disabled: true, text: "Criar espaço" });
    let cancel = this.el("html:button", { class: "liz-sc-cancel", text: "Cancelar" });
    let swatches = this.el("html:div", { class: "liz-sc-colors", hidden: true },
      this.SPACE_COLORS.map(c => this.el("html:button", { class: "liz-sc-swatch", title: names[c] || c, style: `--c:${c}`, "data-c": c })));
    // linha "Perfil" do Zen: as abas novas do espaco abrem nesse perfil (container do Firefox)
    let profiles = [];
    try {
      profiles = ContextualIdentityService.getPublicIdentities().map(ci => ({
        id: ci.userContextId,
        name: ci.name || (ci.l10nId ? ContextualIdentityService.getUserContextLabel(ci.userContextId) : "Perfil " + ci.userContextId),
      }));
    } catch (e) {}
    let profileBtn = this.el("html:button", { class: "liz-sc-profile-btn", text: "Padrão" });
    let profileRow = this.el("html:div", { class: "liz-sc-row liz-sc-profile" }, this.el("html:span", { text: "Perfil" }), profileBtn);
    profileBtn.addEventListener("click", () => {
      let pop = document.getElementById("liz-sc-profile-menu");
      pop?.remove();
      pop = this.el("menupopup", { id: "liz-sc-profile-menu" });
      let pick = (id, name) => {
        profileBtn.textContent = name;
        setFresh({ container: id || undefined });
      };
      let cur = this.spaces.find(x => x.id === fresh.id)?.container || 0;
      this.menuItem(pop, "Padrão", () => pick(0, "Padrão"), { type: "radio", checked: !cur });
      for (let pr of profiles) {
        this.menuItem(pop, pr.name, () => pick(pr.id, pr.name), { type: "radio", checked: cur === pr.id });
      }
      this.sep(pop);
      this.menuItem(pop, "Gerenciar perfis…", () => openPreferences("paneContainers"));
      document.getElementById("mainPopupSet").append(pop);
      pop.openPopup(profileBtn, "after_end");
    });
    let paint = () => {
      icon.style.setProperty("--c", color);
      for (let b of swatches.children) {
        b.toggleAttribute("sel", b.dataset.c === color);
      }
    };
    let panel = this.el("html:div", { id: "liz-space-creator", role: "dialog", "aria-label": "Criar um espaço" },
      this.el("html:div", { class: "liz-sc-body" },
        this.el("html:h2", { text: "Criar um espaço" }),
        this.el("html:p", { text: "Os espaços organizam as suas abas e sessões." }),
        this.el("html:div", { class: "liz-sc-row liz-sc-namerow" }, icon, input),
        swatches,
        profileRow,
        this.el("html:button", { class: "liz-sc-row liz-sc-theme", text: "Tema…", onclick: () => BrowserAddonUI.openAddonsMgr("addons://list/theme") })),
      this.el("html:div", { class: "liz-sc-foot" }, create, cancel));
    icon.addEventListener("click", () => (swatches.hidden = !swatches.hidden));
    swatches.addEventListener("click", e => {
      let c = e.target.closest?.(".liz-sc-swatch")?.dataset.c;
      if (c) {
        color = c;
        paint();
        setFresh({ color });
        input.focus();
      }
    });
    // o espaco novo ja existe enquanto o painel esta aberto (como no Zen); Cancelar apaga ele e volta
    let all = this.spaces;
    let fresh = { id: this.newSpaceId(), name: "Novo espaço", color };
    all.push(fresh);
    this.spaces = all;
    this.switchSpace(fresh.id);
    this._spaceCreatorFreshId = fresh.id;
    let setFresh = patch => {
      let l = this.spaces;
      let f = l.find(x => x.id === fresh.id);
      if (f) {
        Object.assign(f, patch);
        this.spaces = l;
        this.renderSpaceUI();
      }
    };
    let done = () => {
      let name = input.value.trim();
      if (!name) {
        return;
      }
      this._spaceCreatorCancel = null;
      this._spaceCreatorFreshId = null;
      this.closeSpaceCreator();
      setFresh({ name, color });
    };
    input.addEventListener("input", () => (create.disabled = !input.value.trim()));
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        done();
      }
    });
    panel.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.closeSpaceCreator();
      }
    });
    create.addEventListener("click", done);
    this._spaceCreatorCancel = () => {
      this._spaceCreatorCancel = null;
      this._spaceCreatorFreshId = null;
      if (this.spaces.some(x => x.id === fresh.id)) {
        if (this.spaces.some(x => x.id === prevSpace)) {
          this.switchSpace(prevSpace);
        }
        this.deleteSpace(fresh.id);
      }
    };
    cancel.addEventListener("click", () => this.closeSpaceCreator());
    paint();
    // ocupa a barra lateral inteira (como no Zen): fica dentro dela, entre a barra de cima
    // (botoes e endereco) e o rodape (Biblioteca, bolinhas e "+"); com as abas na horizontal vira um cartao
    let root = document.documentElement;
    root.setAttribute("liz-sc-open", "");
    let box = document.getElementById("sidebar-container");
    let vertical = gBrowser.tabContainer.getAttribute("orient") === "vertical" || Services.prefs.getBoolPref("sidebar.verticalTabs", false);
    let br = box && vertical ? box.getBoundingClientRect() : null;
    if (br && br.width > 120 && br.height > 300) {
      let top = 0;
      let nav = document.getElementById("nav-bar");
      if (nav && box.contains(nav)) {
        let nr = nav.getBoundingClientRect();
        if (nr.height && nr.bottom < br.top + br.height / 2) {
          top = nr.bottom - br.top;
        }
      }
      let bottom = 0;
      let foot = document.getElementById("liz-space-footer");
      if (foot && box.contains(foot)) {
        let fr = foot.getBoundingClientRect();
        if (fr.height && fr.top > br.top + br.height / 2) {
          bottom = br.bottom - fr.top;
        }
      }
      panel.classList.add("liz-sc-side");
      Object.assign(panel.style, { top: top + "px", bottom: bottom + "px", width: box.clientWidth + "px" });
      box.append(panel);
      // a barra lateral pode mudar de largura enquanto o painel esta aberto
      let ro = new ResizeObserver(() => panel.isConnected ? (panel.style.width = box.clientWidth + "px") : ro.disconnect());
      ro.observe(box);
    } else {
      panel.classList.add("liz-sc-card");
      root.append(panel);
    }
    this._spaceCreator = panel;
    this._spaceCreatorResize = () => this.closeSpaceCreator();
    window.addEventListener("resize", this._spaceCreatorResize, { once: true });
    input.focus();
  },
  closeSpaceCreator() {
    let cancel = this._spaceCreatorCancel;
    this._spaceCreatorCancel = null;
    let wasOpen = !!this._spaceCreator;
    this._spaceCreator?.remove();
    this._spaceCreator = null;
    document.getElementById("liz-sc-profile-menu")?.remove();
    document.documentElement.removeAttribute("liz-sc-open");
    // no modo compacto, a barra so se esconde se o mouse nao estiver mais em cima dela
    if (wasOpen && !document.getElementById("sidebar-container")?.matches(":hover")) {
      this._compactHideSoon?.();
    }
    if (this._spaceCreatorResize) {
      window.removeEventListener("resize", this._spaceCreatorResize);
      this._spaceCreatorResize = null;
    }
    cancel?.();
  },
  renameSpace(id) {
    let list = this.spaces;
    let s = list.find(x => x.id === id);
    let name = s && this.prompt("Renomear espaço", "Nome do espaço:", s.name);
    if (name) {
      s.name = name;
      this.spaces = list;
      this.renderSpaceUI();
    }
  },
  setSpaceColor(id, color) {
    let list = this.spaces;
    let s = list.find(x => x.id === id);
    if (s) {
      s.color = color;
      this.spaces = list;
      this.renderSpaceUI();
    }
  },
  regularSpaceCount(list = this.spaces) {
    return list.filter(s => s.id !== "novidades").length;
  },
  deleteSpace(id) {
    let list = this.spaces;
    let s = list.find(x => x.id === id);
    if (!s) {
      return;
    }
    let tabs = gBrowser.tabs.filter(t => !t.pinned && this.spaceOf(t) === id);
    let real = tabs.filter(t => !this.isFolderKeeper(t)).length;
    // o ultimo espaco tambem pode ser excluido: no lugar dele entra um espaco novo e vazio
    let last = list.length < 2;
    let msg = `Excluir o espaço "${s.name}"` + (real ? ` e fechar ${real} aba(s)` : "") + "?" + (last ? " Um espaço novo e vazio entra no lugar dele." : "");
    if ((real || last) && !Services.prompt.confirm(window, "Excluir espaço", msg)) {
      return;
    }
    if (last) {
      list.push({ id: this.newSpaceId(), name: "Espaço", color: this.SPACE_COLORS.find(c => c !== s.color) || "#a855f7" });
    }
    let rest = list.filter(x => x.id !== id);
    this.spaces = rest;
    if (this.activeSpaceId === id || this._activeSpace === id) {
      this._activeSpace = null;
      this.switchSpace(rest[0].id);
    }
    if (tabs.length) {
      gBrowser.removeTabs(tabs);
    }
    this.renderSpaceUI();
  },
  moveSpace(id, delta) {
    let list = this.spaces;
    let i = list.findIndex(s => s.id === id);
    let j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) {
      return;
    }
    [list[i], list[j]] = [list[j], list[i]];
    this.spaces = list;
    this.renderSpaceUI();
  },
  moveTabsToSpace(tabs, id) {
    for (let t of tabs) {
      if (t.pinned) {
        continue;
      }
      this.setSpace(t, id);
      if (id === this.activeSpaceId && !this.isFolderKeeper(t)) {
        gBrowser.showTab(t);
      }
    }
    // se a aba ativa saiu do espaco, ir para o espaco dela
    if (tabs.includes(gBrowser.selectedTab) && id !== this.activeSpaceId) {
      this.switchSpace(id);
    } else {
      for (let t of tabs) {
        if (this.spaceOf(t) !== this.activeSpaceId) {
          gBrowser.hideTab(t, "liz-space");
        }
      }
      this.refreshGroups();
    }
  },
  moveGroupToSpace(group, id) {
    this.moveTabsToSpace([...group.tabs], id);
  },

  prompt(title, text, value) {
    let out = { value: value || "" };
    let ok = Services.prompt.prompt(window, title, text, out, null, {});
    return ok ? out.value.trim() : "";
  },

  // ------------------------------------------------------------------ pastas
  // 1.4.2: como no Zen, a pasta nova nasce vazia (e fechada); e so arrastar abas para dentro dela
  newFolder(name = "Nova pasta") {
    let ph = gBrowser.addTrustedTab("about:blank", { inBackground: true, createLazyBrowser: true, skipAnimation: true, lazyTabTitle: name });
    ph.setAttribute("liz-folder-empty", "true");
    this.safe("setCustomTabValue", () => SessionStore.setCustomTabValue(ph, "liz-folder-empty", "1"));
    this.setSpace(ph, this.activeSpaceId);
    let g = gBrowser.addTabGroup([ph], { label: name, color: "purple" });
    gBrowser.hideTab(ph, "liz-folder");
    if (g) {
      g.classList.add("liz-folder");
      g.collapsed = true;
      this.safe("folderMore", () => this.addFolderMoreButton(g));
    }
    return g;
  },

  // ------------------------------------------------------------------ essenciais
  seedEssentials() {
    if (Services.prefs.getBoolPref("liz.essentials.seeded", false) || PrivateBrowsingUtils.isWindowPrivate(window)) {
      return;
    }
    Services.prefs.setBoolPref("liz.essentials.seeded", true);
    for (let [title, url, color] of this.ESSENTIALS) {
      if (gBrowser.tabs.some(t => t.pinned && t.linkedBrowser?.currentURI?.spec?.startsWith(url))) {
        continue;
      }
      let tab = gBrowser.addTrustedTab(url, { inBackground: true, createLazyBrowser: true, lazyTabTitle: title });
      gBrowser.pinTab(tab);
      // icone provisorio em pixel com a inicial, ate o site carregar o dele
      this.safe("essentialIcon", () =>
        gBrowser.setIcon(
          tab,
          this.svgUrl(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="1" width="14" height="14" rx="3" fill="${color}"/>` +
              `<text x="8" y="12" font-family="Segoe UI, sans-serif" font-weight="700" font-size="10" text-anchor="middle" fill="#fff">${title[0]}</text></svg>`
          )
        )
      );
    }
  },

  // Abas fixadas (Essenciais) que ainda nao carregaram mostram o icone do site, nao a letra provisoria:
  // pega o icone guardado no historico ou, se nao houver, baixa o favicon.ico do site uma vez.
  async refreshEssentialIcons() {
    for (let t of [...gBrowser.tabs]) {
      if (!t.pinned || t.closing) {
        continue;
      }
      let url = this.tabUrl(t);
      if (!/^https?:/.test(url)) {
        continue;
      }
      let img = t.getAttribute("image") || "";
      let letter = img.startsWith("data:image/svg+xml") && decodeURIComponent(img).includes('rx="3" fill=');
      if (img && !letter) {
        continue;
      }
      try {
        let page = Services.io.newURI(url);
        let fav = await PlacesUtils.favicons.getFaviconForPage(page).catch(() => null);
        let src = fav?.dataURI?.spec;
        if (!src) {
          let r = await fetch(page.prePath + "/favicon.ico", { credentials: "omit" });
          let blob = r.ok ? await r.blob() : null;
          if (blob && blob.size && /image/.test(blob.type || "image")) {
            src = await new Promise(res => {
              let fr = new FileReader();
              fr.onload = () => res(fr.result);
              fr.onerror = () => res(null);
              fr.readAsDataURL(blob.type ? blob : new Blob([blob], { type: "image/x-icon" }));
            });
          }
        }
        // a aba pode ter carregado nesse meio tempo e ja ter o icone dela
        if (src && !t.closing && (t.getAttribute("image") || "") === img) {
          gBrowser.setIcon(t, src);
        }
      } catch (e) {
        console.warn("Liz: icone do Essencial", url, e);
      }
    }
  },

  // ------------------------------------------------------------------ novidades
  ensureUpdates({ open = false } = {}) {
    if (PrivateBrowsingUtils.isWindowPrivate(window)) {
      return;
    }
    let seen = Services.prefs.getStringPref("liz.updates.version", "");
    // acabou de atualizar (ja tinha outra versao): abre as novidades, como no Zen.
    // Numa instalacao nova quem aparece e a introducao.
    let updated = !!seen && seen !== this.VERSION;
    Services.prefs.setStringPref("liz.updates.version", this.VERSION);
    // a aba de novidades e achada pelo endereco salvo na sessao; copias repetidas sao fechadas
    let isNotes = t => !t.closing && (t.getAttribute("liz-notes") || this.tabUrl(t).startsWith(this.NOTES_URL));
    let all = gBrowser.tabs.filter(isNotes);
    let tab = all.find(t => t.selected) || all[0];
    let extra = all.filter(t => t !== tab);
    if (extra.length) {
      gBrowser.removeTabs(extra, { animate: false, skipPermitUnload: true });
    }
    if (!open && !updated) {
      return;
    }
    // "#atualizado" faz a pagina tocar a abertura animada com a versao nova
    let notesUrl = this.NOTES_URL + (updated ? "#atualizado" : "");
    // 1.4.1: sem espaco "Novidades" nem pasta: a pagina abre como uma aba normal no espaco em que a pessoa esta
    if (!tab) {
      tab = gBrowser.addTrustedTab(notesUrl, { inBackground: true, lazyTabTitle: "Novidades do Liz Browser " + this.VERSION });
    }
    tab.setAttribute("liz-notes", "true");
    this.setSpace(tab, this.activeSpaceId);
    gBrowser.showTab(tab);
    // 1.4.4: a aba de novidades fica dentro da pasta "Liz Patch Notes" do espaco atual
    this.safe("notesFolder", () => {
      let label = "Liz Patch Notes";
      let folder = gBrowser.tabGroups.find(g => g.label === label && g.tabs.some(t => this.spaceOf(t) === this.activeSpaceId));
      if (tab.group && tab.group !== folder) {
        gBrowser.ungroupTab(tab);
      }
      if (!folder) {
        folder = gBrowser.addTabGroup([tab], { label, color: "purple", insertBefore: tab });
        folder?.classList.add("liz-folder");
        if (folder) {
          this.safe("folderMore", () => this.addFolderMoreButton(folder));
        }
      } else if (tab.group !== folder) {
        gBrowser.moveTabToExistingGroup(tab, folder);
      }
      if (folder) {
        folder.collapsed = false;
      }
    });
    gBrowser.selectedTab = tab;
    if (updated) {
      // a sessao restaurada as vezes devolve o foco para a aba antiga logo depois: volta para as novidades
      for (let ms of [400, 1500]) {
        setTimeout(() => {
          if (!tab.closing && gBrowser.selectedTab !== tab && this.spaceOf(tab) === this.activeSpaceId) {
            gBrowser.selectedTab = tab;
          }
        }, ms);
      }
    }
    if (updated ? tab.linkedBrowser.currentURI.spec !== notesUrl : !tab.linkedBrowser.currentURI.spec.startsWith(this.NOTES_URL)) {
      tab.linkedBrowser.loadURI(Services.io.newURI(notesUrl), {
        triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
      });
    }
    this.refreshGroups();
    this.renderSpaceUI();
  },

  // 1.4.1: o espaco "Novidades" (e a pasta "Liz Browser Updates") deixou de existir. As abas que estavam
  // nele vao para o primeiro espaco; quem estava nele volta para esse espaco.
  dropNewsSpace() {
    let raw = [];
    try {
      raw = JSON.parse(Services.prefs.getStringPref("liz.spaces", "") || "[]");
    } catch (e) {}
    if (!Array.isArray(raw) || !raw.some(s => s?.id === "novidades")) {
      return;
    }
    let rest = raw.filter(s => s && s.id !== "novidades");
    if (!rest.length) {
      rest = this.DEFAULT_SPACES.map(s => ({ ...s }));
    }
    let target = rest[0].id;
    for (let t of gBrowser.tabs) {
      if (t.pinned) {
        continue;
      }
      let id = t.getAttribute("liz-space") || this.safe("getCustomTabValue", () => SessionStore.getCustomTabValue(t, "liz-space")) || "";
      if (id === "novidades") {
        this.setSpace(t, target);
      }
    }
    for (let g of [...(gBrowser.tabGroups || [])]) {
      if (g.label === this.UPDATES_FOLDER) {
        for (let t of [...g.tabs]) {
          gBrowser.ungroupTab(t);
        }
      }
    }
    if (Services.prefs.getStringPref("liz.activeSpace", "") === "novidades") {
      Services.prefs.setStringPref("liz.activeSpace", target);
    }
    if (this._activeSpace === "novidades") {
      this._activeSpace = target;
    }
    this.spaces = rest;
  },

  // ------------------------------------------------------------------ interface
  buildUI() {
    let tabsEl = document.getElementById("tabbrowser-tabs");
    let scroll = document.getElementById("tabbrowser-arrowscrollbox");
    if (!tabsEl || !scroll || document.getElementById("liz-space-header")) {
      return;
    }
    // cabecalho do espaco: seta (abre/fecha as pastas), nome e menu "..."
    let header = this.el(
      "html:div",
      { id: "liz-space-header", class: "liz-space-header" },
      this.el("html:button", { id: "liz-space-chev", class: "liz-btn liz-chev", title: "Abrir ou fechar todas as pastas", onclick: () => this.toggleAllFolders() },
        this.el("html:img", { src: this.pxIcon("chev", "#d8b4fe") })),
      this.el("html:span", { id: "liz-space-icon", class: "liz-space-sq" }),
      this.el("html:span", { id: "liz-space-name", class: "liz-space-name", ondblclick: () => this.renameSpace(this.activeSpaceId) }),
      this.el("html:button", { id: "liz-space-more", class: "liz-btn", title: "Opções do espaço", onclick: e => this.toggleMenu("liz-space-menu", () => this.openSpaceMenu(e.currentTarget)) },
        this.el("html:img", { src: this.pxIcon("dots", "#d8b4fe") }))
    );
    header.addEventListener("contextmenu", e => {
      e.preventDefault();
      e.stopPropagation();
      this.openSpaceMenu(e.currentTarget, e);
    });
    tabsEl.insertBefore(header, scroll);

    // trocador de espacos no rodape (como os icones do Zen)
    let footer = this.el("html:div", { id: "liz-space-footer", class: "liz-space-footer" });
    tabsEl.append(footer);

    // menus (popupset da janela)
    let popupset = document.getElementById("mainPopupSet");
    popupset.append(this.el("menupopup", { id: "liz-space-menu" }));
    popupset.append(this.el("menupopup", { id: "liz-folder-menu" }));
    popupset.append(this.el("menupopup", { id: "liz-main-menu" }));

    this.buildLizButton();
    this.renderSpaceUI();
  },

  buildLizButton() {
    // botao do Liz (cubo) no comeco da barra de navegacao
    let nav = document.getElementById("nav-bar");
    let target = document.getElementById("nav-bar-customization-target");
    if (!nav || document.getElementById("liz-menu-button")) {
      return;
    }
    let btn = this.el("toolbarbutton", {
      id: "liz-menu-button",
      class: "toolbarbutton-1 chromeclass-toolbar-additional",
      tooltiptext: "Menu do Liz",
      type: "menu",
      removable: "false",
    });
    btn.addEventListener("mousedown", e => {
      if (e.button === 0) {
        e.preventDefault();
        this.openMainMenu(btn);
      }
    });
    btn.addEventListener("keypress", e => {
      if (e.key === "Enter" || e.key === " ") {
        this.openMainMenu(btn);
      }
    });
    // fora da area personalizavel, para o Firefox nao mandar o botao para o menu de excesso
    nav.insertBefore(btn, target || nav.firstChild);
    this.applyLogo();
  },
  // O icone do Liz (barra lateral) e o icone do Windows (barra de tarefas, area de trabalho e menu Iniciar)
  // andam juntos: escolher em um lugar muda o outro. "cube" e o icone padrao do liz.exe.
  setLogo(key) {
    Services.prefs.setStringPref("liz.ui.logo", key);
    if (!this.isWindows) {
      return;
    }
    let want = key === "cube" ? "default" : key;
    if ((Services.prefs.getStringPref("browser.shell.customIcon.id", "") || "default") === want) {
      return;
    }
    try {
      let { CustomIconManager, ICON_CATALOG } = ChromeUtils.importESModule("moz-src:///browser/components/shell/CustomIconManager.sys.mjs");
      if (want === "default") {
        CustomIconManager.revert().catch(console.error);
      } else if (ICON_CATALOG[want]) {
        CustomIconManager.apply(want).catch(console.error);
      }
    } catch (e) {
      console.error("Liz: icone do Windows", e);
    }
    this.updateWindowsShortcutIcons(key);
  },
  // 1.4.4: o Firefox so troca o icone dos atalhos que ele mesmo criou (e nunca os de "todos os
  // usuarios"), entao o atalho da area de trabalho, o fixado na barra de tarefas e o do menu Iniciar
  // continuavam com o icone antigo. Aqui o Liz troca o icone de todo atalho que abre o liz.exe.
  async updateWindowsShortcutIcons(key = Services.prefs.getStringPref("liz.ui.logo", "cube")) {
    if (!this.isWindows) {
      return;
    }
    try {
      let { ICON_CATALOG } = ChromeUtils.importESModule("moz-src:///browser/components/shell/CustomIconManager.sys.mjs");
      let id = key === "cube" ? 0 : ICON_CATALOG[key]?.iconResourceId;
      if (id === undefined) {
        return;
      }
      let exe = Services.dirsvc.get("XREExeF", Ci.nsIFile).path;
      let q = v => "'" + String(v).replaceAll("'", "''") + "'";
      let script = [
        "$ErrorActionPreference = 'SilentlyContinue'",
        `$exe = ${q(exe)}`,
        `$icon = ${q(id ? `${exe},-${id}` : `${exe},0`)}`,
        "$sh = New-Object -ComObject WScript.Shell",
        "$dirs = @([Environment]::GetFolderPath('StartMenu'), [Environment]::GetFolderPath('CommonStartMenu'), [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('CommonDesktopDirectory'), (Join-Path $env:APPDATA 'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar'))",
        "$n = 0",
        "foreach ($d in $dirs) { if (-not $d -or -not (Test-Path $d)) { continue }; Get-ChildItem -Path $d -Filter *.lnk -Recurse | ForEach-Object { $l = $sh.CreateShortcut($_.FullName); if ($l.TargetPath -ieq $exe -and $l.IconLocation -ne $icon) { $l.IconLocation = $icon; try { $l.Save(); $n++ } catch {} } } }",
        "if ($n) { Start-Process -WindowStyle Hidden -FilePath (Join-Path $env:SystemRoot 'System32/ie4uinit.exe') -ArgumentList '-show' }",
      ].join(String.fromCharCode(10));
      let bytes = new Uint8Array(script.length * 2);
      for (let i = 0; i < script.length; i++) {
        let c = script.charCodeAt(i);
        bytes[i * 2] = c & 255;
        bytes[i * 2 + 1] = c >> 8;
      }
      let b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
      let ps = Services.dirsvc.get("WinD", Ci.nsIFile);
      for (let part of ["System32", "WindowsPowerShell", "v1.0", "powershell.exe"]) {
        ps.append(part);
      }
      let proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
      proc.init(ps);
      proc.startHidden = true;
      proc.noShell = true;
      proc.runAsync(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-EncodedCommand", b64], 6);
    } catch (e) {
      console.error("Liz: icone dos atalhos", e);
    }
  },
  applyLogo() {
    let name = Services.prefs.getStringPref("liz.ui.logo", "cube");
    let url = this.logoUrl(name);
    document.documentElement.style.setProperty("--liz-logo", `url("${url}")`);
  },

  menuItem(popup, label, cmd, attrs = {}) {
    let mi = this.el("menuitem", { label, ...attrs });
    mi.addEventListener("command", cmd);
    popup.append(mi);
    return mi;
  },
  submenu(popup, label, attrs = {}) {
    let m = this.el("menu", { label, ...attrs });
    let p = this.el("menupopup");
    m.append(p);
    popup.append(m);
    return p;
  },
  sep(popup) {
    popup.append(this.el("menuseparator"));
  },
  spaceItemAttrs(s) {
    return {
      class: "menuitem-iconic liz-space-item",
      image: this.svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges"><rect x="2" y="2" width="8" height="8" fill="${s.color}"/></svg>`),
    };
  },

  openMainMenu(anchor) {
    let p = document.getElementById("liz-main-menu");
    p.replaceChildren();
    this.menuItem(p, "Nova aba", () => this.newTabPalette());
    this.menuItem(p, "Nova janela", () => OpenBrowserWindow());
    this.menuItem(p, "Nova janela privada", () => OpenBrowserWindow({ private: true }));
    this.sep(p);
    this.menuItem(p, "Nova pasta", () => this.newFolder());
    this.menuItem(p, "Novo espaço", () => this.addSpace());
    let sp = this.submenu(p, "Ir para o espaço");
    for (let s of this.spaces) {
      this.menuItem(sp, s.name, () => this.switchSpace(s.id), { ...this.spaceItemAttrs(s), type: "radio", checked: s.id === this.activeSpaceId });
    }
    this.sep(p);
    this.menuItem(p, "Tela dividida com a próxima aba", () => this.splitWithNext());
    this.menuItem(p, "Histórico", () => PlacesCommandHook.showPlacesOrganizer("History"));
    this.menuItem(p, "Favoritos", () => PlacesCommandHook.showPlacesOrganizer("AllBookmarks"));
    this.menuItem(p, "Downloads", () => BrowserCommands.downloadsUI());
    this.menuItem(p, "Senhas", () => LoginHelper.openPasswordManager(window, { entryPoint: "mainmenu" }));
    this.menuItem(p, "Extensões e temas", () => BrowserAddonUI.openAddonsMgr());
    this.sep(p);
    let ic = this.submenu(p, "Ícone do navegador");
    let cur = Services.prefs.getStringPref("liz.ui.logo", "cube");
    for (let [key, label] of this.LOGO_CHOICES) {
      this.menuItem(ic, label, () => this.setLogo(key), { type: "radio", checked: key === cur, class: "menuitem-iconic", image: this.logoUrl(key) });
    }
    let side = this.submenu(p, "Barra lateral");
    let compact = Services.prefs.getBoolPref("liz.compact", false);
    this.menuItem(side, "Modo compacto (some e aparece ao passar o mouse)", () => this.toggleCompact(), { type: "checkbox", checked: compact });
    let inSide = Services.prefs.getBoolPref("liz.urlbar.inSidebar", true);
    this.menuItem(side, "Barra de endereço na barra lateral", () => {
      Services.prefs.setBoolPref("liz.urlbar.inSidebar", !inSide);
    }, { type: "checkbox", checked: inSide });
    this.sep(side);
    let wc = Services.prefs.getStringPref("liz.windowControls", "hover");
    this.menuItem(side, "Barra do topo só ao passar o mouse", () => Services.prefs.setStringPref("liz.windowControls", "hover"), { type: "radio", checked: wc === "hover" });
    this.menuItem(side, "Barra do topo sempre visível", () => Services.prefs.setStringPref("liz.windowControls", "fixed"), { type: "radio", checked: wc !== "hover" });
    this.sep(p);
    this.menuItem(p, "Paleta de comandos (Ctrl+T)", () => this.openPalette("new"));
    this.menuItem(p, "Ver introdução", () => this.showIntro());
    this.menuItem(p, "Novidades desta versão", () => this.ensureUpdates({ open: true }), { class: "menuitem-iconic", image: this.pxIcon("spark") });
    this.menuItem(p, "Procurar atualizações", () => this.checkUpdate(true));
    this.menuItem(p, "Configurações", () => openPreferences());
    this.menuItem(p, "Sobre o Liz Browser", () => openAboutDialog());
    p.openPopup(anchor, "after_start", 0, 0, false, false);
  },

  splitWithNext() {
    let tabs = gBrowser.visibleTabs.filter(t => !t.pinned);
    let i = tabs.indexOf(gBrowser.selectedTab);
    let other = tabs[i + 1] || tabs[i - 1];
    if (!other) {
      other = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL);
      this.setSpace(other, this.activeSpaceId);
    }
    this.safe("addSplitView", () => gBrowser.addTabSplitView([gBrowser.selectedTab, other]));
  },

  openSpaceMenu(anchor, event) {
    let s = this.activeSpace;
    let p = document.getElementById("liz-space-menu");
    p.replaceChildren();
    this.menuItem(p, "Alterar nome…", () => this.renameSpace(s.id));
    let colors = this.submenu(p, "Alterar ícone…");
    for (let c of this.SPACE_COLORS) {
      this.menuItem(colors, c, () => this.setSpaceColor(s.id, c), {
        ...this.spaceItemAttrs({ color: c }),
        type: "radio",
        checked: c === s.color,
        label: { "#a855f7": "Roxo", "#ec4899": "Rosa", "#3b82f6": "Azul", "#22c55e": "Verde", "#f59e0b": "Amarelo", "#ef4444": "Vermelho", "#14b8a6": "Turquesa", "#94a3b8": "Prata", "#71717a": "Cinza", "#0a0a0a": "Preto" }[c],
      });
    }
    this.menuItem(p, "Tema…", () => BrowserAddonUI.openAddonsMgr("addons://list/theme"));
    // 1.4.2: "Definir perfil" como no Zen: as abas novas deste espaco abrem nesse perfil (container do Firefox)
    let prof = this.submenu(p, "Definir perfil");
    let ids = [];
    try {
      ids = ContextualIdentityService.getPublicIdentities();
    } catch (e) {}
    this.menuItem(prof, "Padrão", () => this.setSpaceField(s.id, "container", 0), { type: "radio", checked: !s.container });
    for (let ci of ids) {
      let label = ci.name || (ci.l10nId ? ContextualIdentityService.getUserContextLabel(ci.userContextId) : "Perfil " + ci.userContextId);
      this.menuItem(prof, label, () => this.setSpaceField(s.id, "container", ci.userContextId), { type: "radio", checked: s.container === ci.userContextId });
    }
    this.sep(prof);
    this.menuItem(prof, "Gerenciar perfis…", () => openPreferences("paneContainers"));
    this.sep(p);
    for (let sp of this.spaces) {
      this.menuItem(p, sp.name, () => this.switchSpace(sp.id), { type: "checkbox", checked: sp.id === s.id });
    }
    this.sep(p);
    let manage = this.submenu(p, "Gerenciar espaços…");
    this.menuItem(manage, "Mover este espaço para cima", () => this.moveSpace(s.id, -1), { disabled: this.spaces[0].id === s.id });
    this.menuItem(manage, "Mover este espaço para baixo", () => this.moveSpace(s.id, 1), { disabled: this.spaces.at(-1).id === s.id });
    this.menuItem(p, "Descarregar espaço", () => this.unloadSpace(s.id));
    this.menuItem(p, "Descarregar todos os outros espaços", () => this.spaces.filter(x => x.id !== s.id).forEach(x => this.unloadSpace(x.id)));
    this.sep(p);
    this.menuItem(p, "Nova pasta", () => this.newFolder(), { class: "menuitem-iconic", image: this.pxIcon("folder") });
    this.menuItem(p, "Criar espaço", () => this.addSpace());
    this.menuItem(p, "Compartilhar espaço…", () => this.shareSpace(s.id));
    this.menuItem(p, "Excluir espaço", () => this.deleteSpace(s.id));
    this.sep(p);
    this.menuItem(p, "Regras de direcionamento…", () => this.editSpaceRoutes(s.id));
    let header = document.getElementById("liz-space-header");
    header?.setAttribute("menu-open", "");
    p.addEventListener("popuphidden", e => e.target === p && header?.removeAttribute("menu-open"), { once: true });
    if (event) {
      p.openPopupAtScreen(event.screenX, event.screenY, true, event);
    } else {
      p.openPopup(anchor, "after_end", 0, 0, false, false);
    }
  },
  setSpaceField(id, key, value) {
    let list = this.spaces;
    let sp = list.find(x => x.id === id);
    if (sp) {
      if (value === 0 || value === null || value === "" || (Array.isArray(value) && !value.length)) {
        delete sp[key];
      } else {
        sp[key] = value;
      }
      this.spaces = list;
    }
  },
  // "Compartilhar espaco": copia o nome e os links das abas do espaco (pastas incluidas)
  shareSpace(id) {
    let sp = this.spaces.find(x => x.id === id);
    let lines = [];
    let lastGroup = null;
    for (let t of gBrowser.tabs) {
      if (t.pinned || t.closing || this.isFolderKeeper(t) || t.hasAttribute("liz-empty") || this.spaceOf(t) !== id) {
        continue;
      }
      let url = this.tabUrl(t);
      if (!/^https?:/.test(url)) {
        continue;
      }
      if (t.group !== lastGroup) {
        lastGroup = t.group;
        if (t.group) {
          lines.push("", "📁 " + (t.group.label || "Pasta"));
        }
      }
      lines.push((t.group ? "  " : "") + t.label + " - " + url);
    }
    if (!lines.length) {
      Services.prompt.alert(window, "Compartilhar espaço", `O espaço "${sp?.name}" não tem páginas para compartilhar.`);
      return;
    }
    let text = `Espaço "${sp?.name}" no Liz Browser:\n` + lines.join("\n").replace(/^\n/, "");
    Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(text);
    Services.prompt.alert(window, "Compartilhar espaço", `Os links das abas do espaço "${sp?.name}" foram copiados. É só colar onde quiser enviar.`);
  },
  // "Regras de direcionamento" (Space Routing do Zen): sites que sempre abrem neste espaco
  editSpaceRoutes(id) {
    let sp = this.spaces.find(x => x.id === id);
    if (!sp) {
      return;
    }
    let out = { value: (sp.sites || []).join(", ") };
    let ok = Services.prompt.prompt(window, "Regras de direcionamento",
      `Sites que sempre abrem no espaço "${sp.name}", separados por vírgula (exemplo: youtube.com, github.com). Quando uma aba nova abrir um desses sites, ela vai para este espaço.`, out, null, {});
    if (!ok) {
      return;
    }
    let sites = out.value.split(/[,;\s]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")).filter(Boolean);
    this.setSpaceField(id, "sites", [...new Set(sites)]);
  },
  initSpaceRouting() {
    // so a primeira pagina de uma aba nova conta (abas restauradas nao mudam de espaco)
    gBrowser.tabContainer.addEventListener("TabOpen", e => {
      e.target._lizRoute = true;
    });
    gBrowser.addTabsProgressListener({
      onLocationChange: (browser, webProgress, request, location) => {
        if (!webProgress?.isTopLevel || !location) {
          return;
        }
        let tab = gBrowser.getTabForBrowser(browser);
        if (!tab?._lizRoute || !/^https?$/.test(location.scheme)) {
          return;
        }
        tab._lizRoute = false;
        if (tab.pinned || tab.group || tab.hasAttribute("liz-glance")) {
          return;
        }
        let host = "";
        try {
          host = location.host.toLowerCase().replace(/^www\./, "");
        } catch (e) {
          return;
        }
        let target = this.spaces.find(sp => (sp.sites || []).some(site => host === site || host.endsWith("." + site)));
        if (!target || target.id === this.spaceOf(tab)) {
          return;
        }
        let wasSelected = tab.selected;
        tab.removeAttribute("liz-empty");
        this.moveTabsToSpace([tab], target.id);
        if (wasSelected) {
          this.switchSpace(target.id);
          gBrowser.selectedTab = tab;
        }
      },
    });
  },
  unloadSpace(id) {
    for (let t of gBrowser.tabs) {
      if (!t.pinned && !t.selected && !t.hasAttribute("pending") && this.spaceOf(t) === id) {
        try {
          gBrowser.discardBrowser(t, { forceDiscard: true });
        } catch (e) {}
      }
    }
  },
  clearSpace() {
    let id = this.activeSpaceId;
    let loose = gBrowser.tabs.filter(t => !t.pinned && !t.group && !t.closing && this.spaceOf(t) === id);
    if (!loose.length) {
      return;
    }
    if (loose.length >= gBrowser.visibleTabs.filter(t => !t.pinned).length) {
      let nt = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL, { inBackground: false });
      this.setSpace(nt, id);
    }
    gBrowser.removeTabs(loose, { animate: true });
  },

  // ------------------------------------------------------------------ estilo Zen: linha do topo, endereco e painel do site
  // ------------------------------------------------------------------ 1.2.3: modo compacto como no Zen
  // botao "Alternar modo compacto": clicou, a barra lateral some e aparece ao passar o mouse na borda
  // esquerda; clicou de novo, ela fica fixa.
  initCompact() {
    let root = document.documentElement;
    if (!document.getElementById("liz-compact-edge")) {
      root.append(this.el("html:div", { id: "liz-compact-edge" }));
    }
    let apply = () => {
      let on = Services.prefs.getBoolPref("liz.compact", false);
      root.toggleAttribute("liz-compact", on);
      // ligou com o mouse em cima da barra: ela so some quando o mouse sair
      if (on && document.getElementById("sidebar-container")?.matches(":hover")) {
        root.setAttribute("liz-compact-show", "");
      } else if (!on) {
        root.removeAttribute("liz-compact-show");
      }
      let btn = document.getElementById("sidebar-button");
      if (btn) {
        btn.setAttribute("tooltiptext", on ? "Fixar a barra lateral" : "Modo compacto (ocultar a barra lateral)");
        btn.toggleAttribute("liz-compact-on", on);
      }
    };
    apply();
    Services.prefs.addObserver("liz.compact", apply);
    window.addEventListener("unload", () => Services.prefs.removeObserver("liz.compact", apply), { once: true });
    // o botao da barra lateral passa a alternar o modo compacto (em vez de recolher para icones)
    window.addEventListener("command", e => {
      if (e.target?.id === "sidebar-button" && root.hasAttribute("liz-urlbar-sidebar")) {
        e.stopPropagation();
        e.preventDefault();
        this.toggleCompact();
      }
    }, true);
    // 1.2.6: mostrar/esconder com atraso. Antes era so CSS (:hover); enquanto a barra deslizava, o mouse
    // passava por cima da pagina, o :hover sumia e a barra voltava a se esconder antes de dar para clicar.
    let edge = document.getElementById("liz-compact-edge");
    let container = document.getElementById("sidebar-container");
    let hideTimer = null;
    let show = () => {
      clearTimeout(hideTimer);
      hideTimer = null;
      root.setAttribute("liz-compact-show", "");
    };
    let hideSoon = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        hideTimer = null;
        if (container?.matches(":hover") || edge.matches(":hover")) {
          return;
        }
        root.removeAttribute("liz-compact-show");
      }, 450);
    };
    this._compactHideSoon = hideSoon;
    edge.addEventListener("mouseenter", show);
    edge.addEventListener("mouseleave", hideSoon);
    container?.addEventListener("mouseenter", () => root.hasAttribute("liz-compact") && show());
    container?.addEventListener("mousemove", () => hideTimer && root.hasAttribute("liz-compact") && show());
    container?.addEventListener("mouseleave", () => root.hasAttribute("liz-compact") && hideSoon());
    // 1.4.2: sem nenhuma aba no espaco (so a pagina vazia), a barra fica aberta mesmo no modo compacto,
    // para dar para abrir uma aba ou trocar de espaco sem procurar a borda da janela
    let emptyPending = false;
    let checkEmpty = () => {
      emptyPending = false;
      let sel = gBrowser.selectedTab;
      let space = this.activeSpaceId;
      let real = gBrowser.tabs.some(t => !t.pinned && !t.closing && !t.hasAttribute("liz-empty") && !t.hasAttribute("liz-glance") && !this.isFolderKeeper(t) && this.spaceOf(t) === space);
      let wasEmpty = root.hasAttribute("liz-compact-empty");
      let empty = !real && !sel?.pinned;
      root.toggleAttribute("liz-compact-empty", empty);
      if (wasEmpty && !empty && root.hasAttribute("liz-compact")) {
        hideSoon();
      }
    };
    let queueEmpty = () => {
      if (!emptyPending) {
        emptyPending = true;
        setTimeout(checkEmpty, 50);
      }
    };
    for (let type of ["TabOpen", "TabClose", "TabSelect", "TabShow", "TabHide", "TabPinned", "TabUnpinned", "TabAttrModified"]) {
      gBrowser.tabContainer.addEventListener(type, queueEmpty);
    }
    queueEmpty();
    // com um menu aberto a partir da barra lateral, ela nao some
    let side = () => document.getElementById("sidebar-container");
    // 1.4.2: qualquer menu aberto enquanto a barra esta a mostra (botao direito numa pasta ou aba, "...",
    // "+") segura a barra ate o ultimo menu fechar. Antes so valia quando o Firefox dizia de onde o menu
    // veio, e o menu da pasta (aberto pelo Liz) fazia a barra recolher.
    let holding = new Set();
    window.addEventListener("popupshown", e => {
      let pop = e.target;
      if (!root.hasAttribute("liz-compact") || pop.localName === "tooltip" || pop.id === "liz-compact-edge") {
        return;
      }
      let t = pop.triggerNode || pop.anchorNode;
      let fromSide = (t && side()?.contains(t)) || pop.id === "tabgroup-preview-panel" ||
        ["liz-folder-menu", "liz-space-menu", "liz-plus-menu", "tabContextMenu", "tab-group-editor"].includes(pop.id) ||
        root.hasAttribute("liz-compact-show");
      if (!fromSide || holding.has(pop)) {
        return;
      }
      holding.add(pop);
      root.setAttribute("liz-compact-hold", "");
      pop.addEventListener("popuphidden", ev => {
        if (ev.target !== pop) {
          return;
        }
        holding.delete(pop);
        if (!holding.size) {
          root.removeAttribute("liz-compact-hold");
          // continua aberta se o mouse ainda esta em cima da barra
          if (container?.matches(":hover")) {
            show();
          } else {
            hideSoon();
          }
        }
      });
    });
  },
  toggleCompact() {
    let on = !Services.prefs.getBoolPref("liz.compact", false);
    // a barra precisa estar aberta (nao em icones) para aparecer inteira ao passar o mouse
    let sm = document.querySelector("sidebar-main");
    if (Services.prefs.getStringPref("sidebar.visibility", "always-show") === "expand-on-hover") {
      Services.prefs.setStringPref("sidebar.visibility", "always-show");
    }
    if (sm && !sm.hasAttribute("expanded")) {
      try {
        SidebarController._state.launcherExpanded = true;
        SidebarController.updateToolbarButton?.();
      } catch (e) {
        console.error("Liz: expandir barra lateral", e);
      }
    }
    Services.prefs.setBoolPref("liz.compact", on);
  },
  // arrastar pasta: a propria pasta acompanha o mouse; a "imagem fantasma" do Windows ao lado do mouse sai
  initFolderDragImage() {
    let blank = this.el("html:canvas", { width: "1", height: "1", style: "position:fixed;left:-10px;top:-10px;width:1px;height:1px" });
    document.documentElement.append(blank);
    window.addEventListener("dragstart", e => {
      let t = e.originalTarget;
      if (!t?.closest || !t.closest(".tab-group-label-container, .tab-group-label") || !gBrowser.tabContainer.contains(t)) {
        return;
      }
      let dt = e.dataTransfer;
      dt.setDragImage = () => DataTransfer.prototype.setDragImage.call(dt, blank, 0, 0);
    }, true);
  },

  // ------------------------------------------------------------------ 1.2.4: Biblioteca (como a Library do Zen)
  // botao no canto inferior direito da barra lateral; abre um painel com Mídia, Downloads, Espaços e Histórico
  LIB_SECTIONS: [
    ["media", "Mídia", "chrome://browser/skin/tabbrowser/tab-audio-playing-small.svg"],
    ["downloads", "Downloads", "chrome://browser/skin/downloads/downloads.svg"],
    ["bookmarks", "Favoritos", "chrome://browser/skin/bookmark-hollow.svg"],
    ["spaces", "Espaços", "chrome://browser/skin/window.svg"],
    ["history", "Histórico", "chrome://browser/skin/history.svg"],
  ],
  // 1.2.5: rodape como no Zen: so a Biblioteca (esquerda) e o "+" (direita); o resto foi para dentro da Biblioteca
  libraryButton() {
    return this.el("html:button", { id: "liz-library-button", class: "liz-foot-btn", title: "Biblioteca", onclick: () => this.toggleLibrary() },
      this.el("html:img", { src: "chrome://browser/skin/library.svg" }));
  },
  openPlusMenu(anchor) {
    let m = document.getElementById("liz-plus-menu") || this.el("menupopup", { id: "liz-plus-menu" });
    document.getElementById("mainPopupSet").append(m);
    m.replaceChildren();
    this.menuItem(m, "Nova aba", () => this.newTabPalette());
    this.menuItem(m, "Nova pasta", () => this.newFolder());
    m.append(this.el("menuseparator"));
    this.menuItem(m, "Novo espaço", () => this.addSpace());
    m.openPopup(anchor, "before_end");
  },
  // esconde os icones do Firefox no rodape da barra lateral (favoritos, historico, senhas, configuracoes)
  hideSidebarTools() {
    let sm = document.querySelector("sidebar-main");
    let tries = 0;
    let go = () => {
      let sr = sm?.shadowRoot;
      if (!sr) {
        if (tries++ < 50) {
          setTimeout(go, 200);
        }
        return;
      }
      if (!this._toolsSheet) {
        this._toolsSheet = new CSSStyleSheet();
        this._toolsSheet.replaceSync(".buttons-wrapper, #sidebar-tools-and-extensions-splitter { display: none !important; }");
      }
      if (!sr.adoptedStyleSheets.includes(this._toolsSheet)) {
        sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, this._toolsSheet];
      }
    };
    go();
  },
  initLibrary() {
    this.hideSidebarTools();
    window.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.getElementById("liz-library")?.hasAttribute("open")) {
        this.closeLibrary();
      }
    }, true);
    window.addEventListener("mousedown", e => {
      let lib = document.getElementById("liz-library");
      if (lib?.hasAttribute("open") && !lib.contains(e.originalTarget) && e.originalTarget?.id !== "liz-library-button" && !e.originalTarget?.closest?.("#liz-library-button, menupopup, panel")) {
        this.closeLibrary();
      }
    }, true);
  },
  toggleLibrary(section) {
    let lib = document.getElementById("liz-library");
    if (lib?.hasAttribute("open") && !section) {
      this.closeLibrary();
    } else {
      this.openLibrary(section || this._libSection || "history");
    }
  },
  closeLibrary() {
    document.getElementById("liz-library")?.removeAttribute("open");
    document.documentElement.removeAttribute("liz-compact-hold");
    // modo compacto: a barra some depois de fechar a biblioteca se o mouse nao estiver nela
    this._compactHideSoon?.();
  },
  openLibrary(section) {
    let lib = document.getElementById("liz-library");
    if (!lib) {
      lib = this.el("html:div", { id: "liz-library" },
        this.el("html:nav", { class: "liz-lib-nav" }),
        this.el("html:div", { class: "liz-lib-body" }));
      document.documentElement.append(lib);
    }
    this._libSection = section;
    // abas na horizontal: a Biblioteca comeca logo abaixo das barras do topo
    let tb = document.getElementById("navigator-toolbox")?.getBoundingClientRect();
    document.documentElement.style.setProperty("--liz-lib-top", Math.round(tb?.bottom || 0) + "px");
    let nav = lib.querySelector(".liz-lib-nav");
    nav.replaceChildren(
      this.el("html:div", { class: "liz-lib-sections" },
        ...this.LIB_SECTIONS.map(([id, label, icon]) => this.el("html:button", {
          class: "liz-lib-tab", selected: id === section, onclick: () => this.openLibrary(id),
        }, this.el("html:img", { src: icon }), this.el("html:span", { text: label })))),
      this.el("html:div", { class: "liz-lib-navfoot" },
        this.el("html:button", { class: "liz-lib-iconbtn", title: "Voltar", onclick: () => this.closeLibrary() },
          this.el("html:img", { src: "chrome://global/skin/icons/arrow-left.svg" })),
        this.el("html:button", { class: "liz-lib-iconbtn", title: "Temas", onclick: () => { this.closeLibrary(); BrowserAddonUI.openAddonsMgr("addons://list/theme"); } },
          this.el("html:img", { src: "chrome://browser/skin/customize.svg" })),
        this.el("html:button", { class: "liz-lib-iconbtn", title: "Senhas", onclick: () => { this.closeLibrary(); openTrustedLinkIn("about:logins", "tab"); } },
          this.el("html:img", { src: "chrome://browser/skin/login.svg" })),
        this.el("html:button", { class: "liz-lib-iconbtn", title: "Configurações", onclick: () => { this.closeLibrary(); openPreferences(); } },
          this.el("html:img", { src: "chrome://global/skin/icons/settings.svg" }))));
    let body = lib.querySelector(".liz-lib-body");
    body.replaceChildren();
    lib.setAttribute("open", "");
    if (document.documentElement.hasAttribute("liz-compact")) {
      document.documentElement.setAttribute("liz-compact-hold", "");
    }
    this.safe("lib-" + section, () => this["lib_" + section](body));
  },
  libRow({ icon, title, sub, onclick, actions = [] }) {
    let row = this.el("html:div", { class: "liz-lib-row", onclick },
      this.el("html:img", { class: "liz-lib-favicon", src: icon || "chrome://global/skin/icons/defaultFavicon.svg" }),
      this.el("html:div", { class: "liz-lib-text" },
        this.el("html:div", { class: "liz-lib-title", text: title || "" }),
        sub ? this.el("html:div", { class: "liz-lib-sub", text: sub }) : ""),
      ...actions);
    row.querySelector(".liz-lib-favicon").addEventListener("error", e => {
      e.target.src = "chrome://global/skin/icons/defaultFavicon.svg";
    }, { once: true });
    return row;
  },
  libEmpty(body, text) {
    body.append(this.el("html:div", { class: "liz-lib-empty", text }));
  },
  shortUrl(url) {
    return String(url).replace(/^https?:\/\/(www\.)?/, "");
  },

  async lib_history(body) {
    let filter = this._libHistFilter || "all";
    let input = this.el("html:input", { class: "liz-lib-search", type: "search", placeholder: "Procurar no histórico…" });
    let filters = [["today", "Hoje"], ["week", "Últimos 7 dias"], ["month", "Últimos 30 dias"], ["all", "Tudo"]];
    let filterBtn = this.el("html:button", { class: "liz-lib-filter", onclick: e => {
      let m = document.getElementById("liz-lib-filter-menu") || this.el("menupopup", { id: "liz-lib-filter-menu" });
      document.getElementById("mainPopupSet").append(m);
      m.replaceChildren();
      for (let [id, label] of filters) {
        this.menuItem(m, label, () => {
          this._libHistFilter = id;
          this.openLibrary("history");
        }, { type: "radio", checked: id === filter });
      }
      m.openPopup(e.currentTarget, "after_end");
    } }, this.el("html:img", { src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='context-fill' stroke-width='1.4' stroke-linecap='round'%3E%3Ccircle cx='8' cy='8' r='6.3'/%3E%3Cpath d='M5 6.3h6M6 8.3h4M7 10.3h2'/%3E%3C/svg%3E" }), filters.find(f => f[0] === filter)[1]);
    let list = this.el("html:div", { class: "liz-lib-list" });
    body.append(this.el("html:div", { class: "liz-lib-head" }, input, filterBtn), list);
    let since = { today: new Date().setHours(0, 0, 0, 0), week: Date.now() - 7 * 864e5, month: Date.now() - 30 * 864e5, all: 0 }[filter];
    let run = async () => {
      let q = input.value.trim();
      let db = await PlacesUtils.promiseDBConnection();
      let rows = await db.executeCached(
        `SELECT url, title, last_visit_date AS d FROM moz_places
         WHERE last_visit_date IS NOT NULL AND hidden = 0 AND last_visit_date >= :since
           AND (:q = '' OR title LIKE :pat ESCAPE '/' OR url LIKE :pat ESCAPE '/')
         ORDER BY last_visit_date DESC LIMIT 300`,
        { since: since * 1000, q, pat: "%" + q.replace(/[/%_]/g, "/$&") + "%" });
      if (input.value.trim() !== q) {
        return;
      }
      list.replaceChildren();
      if (!rows.length) {
        this.libEmpty(list, q ? "Nada encontrado." : "O histórico está vazio.");
        return;
      }
      let today = new Date().setHours(0, 0, 0, 0), lastGroup = null;
      for (let r of rows) {
        let url = r.getResultByName("url"), d = r.getResultByName("d") / 1000;
        let group = d >= today ? "Hoje" : d >= today - 864e5 ? "Ontem" : new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
        if (group !== lastGroup) {
          list.append(this.el("html:div", { class: "liz-lib-group", text: group }));
          lastGroup = group;
        }
        list.append(this.libRow({
          icon: "page-icon:" + url, title: r.getResultByName("title") || this.shortUrl(url), sub: this.shortUrl(url),
          onclick: e => {
            this.closeLibrary();
            openTrustedLinkIn(url, e.ctrlKey || e.button === 1 ? "tabshifted" : "tab");
          },
        }));
      }
    };
    let timer;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(run, 150);
    });
    await run();
    input.focus();
  },

  async lib_bookmarks(body) {
    let input = this.el("html:input", { class: "liz-lib-search", type: "search", placeholder: "Procurar nos favoritos…" });
    let list = this.el("html:div", { class: "liz-lib-list" });
    body.append(this.el("html:div", { class: "liz-lib-head" }, input,
      this.el("html:button", { class: "liz-lib-filter", onclick: () => { this.closeLibrary(); PlacesCommandHook.showPlacesOrganizer("AllBookmarks"); } }, "Organizar")), list);
    let run = async () => {
      let q = input.value.trim();
      let db = await PlacesUtils.promiseDBConnection();
      let rows = await db.executeCached(
        `SELECT h.url AS url, b.title AS title FROM moz_bookmarks b JOIN moz_places h ON h.id = b.fk
         WHERE b.type = 1 AND h.url NOT LIKE :place ESCAPE '/'
           AND (:q = '' OR b.title LIKE :pat ESCAPE '/' OR h.url LIKE :pat ESCAPE '/')
         ORDER BY b.dateAdded DESC LIMIT 300`,
        { q, place: "place:%", pat: "%" + q.replace(/[/%_]/g, "/$&") + "%" });
      if (input.value.trim() !== q) {
        return;
      }
      list.replaceChildren();
      if (!rows.length) {
        this.libEmpty(list, q ? "Nada encontrado." : "Nenhum favorito ainda.");
        return;
      }
      for (let r of rows) {
        let url = r.getResultByName("url");
        list.append(this.libRow({
          icon: "page-icon:" + url, title: r.getResultByName("title") || this.shortUrl(url), sub: this.shortUrl(url),
          onclick: () => {
            this.closeLibrary();
            openTrustedLinkIn(url, "tab");
          },
        }));
      }
    };
    let timer;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(run, 150);
    });
    await run();
    input.focus();
  },

  async lib_downloads(body) {
    const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
    const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
    let list = this.el("html:div", { class: "liz-lib-list" });
    body.append(this.el("html:div", { class: "liz-lib-head" },
      this.el("html:div", { class: "liz-lib-h", text: "Downloads" }),
      this.el("html:button", { class: "liz-lib-filter", onclick: async () => {
        let dir = await Downloads.getPreferredDownloadsDirectory();
        try {
          new FileUtils.File(dir).launch();
        } catch (e) {
          console.error("Liz: abrir pasta de downloads", e);
        }
      } }, this.el("html:img", { src: "chrome://global/skin/icons/folder.svg" }), "Abrir pasta")), list);
    let all = await (await Downloads.getList(Downloads.ALL)).getAll();
    if (!all.length) {
      this.libEmpty(list, "Nenhum download ainda.");
      return;
    }
    for (let d of all.slice().reverse()) {
      let path = d.target?.path || "";
      let name = path.split(/[\\/]/).pop() || this.shortUrl(d.source.url);
      let status = d.succeeded ? (d.target.exists === false ? "Arquivo removido" : DownloadUtils.convertByteUnits(d.target.size || d.totalBytes || 0).join(" "))
        : d.error ? "Falhou" : d.canceled ? "Cancelado" : `${d.progress || 0}%`;
      list.append(this.libRow({
        icon: path ? "moz-icon://" + encodeURI(path.replace(/\\/g, "/")) + "?size=16" : null,
        title: name, sub: `${status} · ${this.shortUrl(d.source.url)}`,
        onclick: () => d.succeeded && d.launch().catch(() => {}),
        actions: [this.el("html:button", { class: "liz-lib-iconbtn", title: "Mostrar na pasta", onclick: e => {
          e.stopPropagation();
          d.showContainingDirectory().catch(() => {});
        } }, this.el("html:img", { src: "chrome://global/skin/icons/folder.svg" }))],
      }));
    }
  },

  lib_spaces(body) {
    let list = this.el("html:div", { class: "liz-lib-list" });
    body.append(this.el("html:div", { class: "liz-lib-head" },
      this.el("html:div", { class: "liz-lib-h", text: "Espaços" }),
      this.el("html:button", { class: "liz-lib-filter", onclick: () => { this.closeLibrary(); this.addSpace(); } },
        this.el("html:img", { src: "chrome://global/skin/icons/plus.svg" }), "Novo espaço")), list);
    for (let sp of this.spaces) {
      let tabs = gBrowser.tabs.filter(t => !t.pinned && t.getAttribute("liz-space") === sp.id);
      let folders = gBrowser.tabGroups.filter(g => g.getAttribute("liz-space") === sp.id).length;
      let row = this.libRow({
        title: sp.name, sub: `${tabs.length} ${tabs.length === 1 ? "aba" : "abas"} · ${folders} ${folders === 1 ? "pasta" : "pastas"}`,
        onclick: () => {
          this.closeLibrary();
          this.switchSpace(sp.id);
        },
      });
      let dot = this.el("html:span", { class: "liz-lib-dot" });
      dot.style.background = sp.color;
      row.querySelector(".liz-lib-favicon").replaceWith(dot);
      row.toggleAttribute("selected", sp.id === this.activeSpaceId);
      list.append(row);
    }
  },

  lib_media(body) {
    let list = this.el("html:div", { class: "liz-lib-list" });
    body.append(this.el("html:div", { class: "liz-lib-head" }, this.el("html:div", { class: "liz-lib-h", text: "Mídia tocando" })), list);
    let tabs = gBrowser.tabs.filter(t => t.soundPlaying || t.muted || t.activeMediaBlocked);
    if (!tabs.length) {
      this.libEmpty(list, "Nenhuma aba está tocando som agora.");
      return;
    }
    for (let t of tabs) {
      let mute = this.el("html:button", { class: "liz-lib-iconbtn", title: t.muted ? "Ativar som" : "Silenciar", onclick: e => {
        e.stopPropagation();
        t.toggleMuteAudio();
        this.openLibrary("media");
      } }, this.el("html:img", { src: t.muted ? "chrome://browser/skin/tabbrowser/tab-audio-muted-small.svg" : "chrome://browser/skin/tabbrowser/tab-audio-playing-small.svg" }));
      list.append(this.libRow({
        icon: t.getAttribute("image"), title: t.label, sub: this.shortUrl(t.linkedBrowser.currentURI.spec),
        onclick: () => {
          this.closeLibrary();
          let sid = t.getAttribute("liz-space");
          if (sid && sid !== this.activeSpaceId) {
            this.switchSpace(sid);
          }
          gBrowser.selectedTab = t;
        },
        actions: [mute],
      }));
    }
  },

  buildZenBits() {
    // "Limpar": fecha as abas soltas do espaco (as pastas ficam)
    let tabsEl = document.getElementById("tabbrowser-tabs");
    // o "Nova aba" que aparece na lista e o de dentro da area das abas
    let newtab = document.getElementById("tabs-newtab-button") || document.getElementById("vertical-tabs-newtab-button");
    if (tabsEl && newtab && !document.getElementById("liz-clear-row")) {
      let row = this.el("html:div", { id: "liz-clear-row" },
        this.el("html:span", { class: "liz-clear-line" }),
        this.el("html:button", { id: "liz-clear-button", title: "Fechar as abas soltas deste espaço (as pastas continuam)", onclick: () => this.clearSpace() }, "↓ Limpar"));
      newtab.before(row);
    }
    // menu "⋯" (menu do Firefox) ganha a entrada do Menu do Liz (a vista so existe depois da 1a abertura)
    window.addEventListener("ViewShowing", e => {
      if (e.target.id !== "appMenu-mainView" || document.getElementById("liz-appmenu-item")) {
        return;
      }
      let body = e.target.querySelector(".panel-subview-body");
      if (!body) {
        return;
      }
      let b = this.el("toolbarbutton", { id: "liz-appmenu-item", class: "subviewbutton", label: "Menu do Liz…" });
      b.addEventListener("command", () => {
        PanelUI.hide();
        this.openMainMenu(document.getElementById("PanelUI-menu-button"));
      });
      body.prepend(b, this.el("toolbarseparator"));
    }, true);
    // dois botoes no fim da barra de endereco: copiar endereco e painel do site
    let pab = document.getElementById("page-action-buttons");
    if (pab && !document.getElementById("liz-copy-url")) {
      let mk = (id, title, fn) => {
        let b = this.el("hbox", { id, class: "urlbar-page-action liz-url-action", role: "button", tooltiptext: title });
        b.append(this.el("image", { class: "urlbar-icon" }));
        b.addEventListener("click", e => {
          if (e.button === 0) {
            e.stopPropagation();
            fn(e);
          }
        });
        b.addEventListener("mousedown", e => e.stopPropagation());
        return b;
      };
      pab.append(
        mk("liz-copy-url", "Copiar endereço", () => {
          let url = gBrowser.selectedBrowser.currentURI?.displaySpec || "";
          Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(url);
          this.toast("Endereço copiado");
        }),
        mk("liz-site-panel-button", "Painel do site", e => this.openSitePanel(e))
      );
    }
  },
  async openSitePanel(event) {
    let anchor = document.getElementById("liz-site-panel-button");
    let panel = document.getElementById("liz-site-panel");
    if (!panel) {
      panel = this.el("panel", { id: "liz-site-panel", type: "arrow", role: "dialog", noautofocus: "true" });
      document.getElementById("mainPopupSet").append(panel);
    }
    let close = () => panel.hidePopup();
    let qa = (icon, title, fn) => this.el("html:button", { class: "liz-sp-quick", title, onclick: e => { close(); fn(e); } },
      this.el("html:img", { src: icon }));
    let body = this.el("html:div", { class: "liz-sp" });
    body.append(this.el("html:div", { class: "liz-sp-row" },
      qa("chrome://browser/skin/bookmark-hollow.svg", "Adicionar aos favoritos", () => PlacesCommandHook.bookmarkPage()),
      qa("chrome://browser/skin/reader-mode.svg", "Modo leitura", () => document.getElementById("reader-mode-button")?.click() || document.getElementById("View:ReaderView")?.doCommand()),
      qa("chrome://browser/skin/screenshot.svg", "Captura de tela", () => document.getElementById("Browser:Screenshot")?.doCommand()),
      qa("chrome://browser/skin/share.svg", "Compartilhar (enviar link)", () => document.getElementById("Browser:SendLink")?.doCommand())));
    // extensoes
    body.append(this.el("html:div", { class: "liz-sp-title liz-sp-title-row" },
      this.el("html:span", { text: "Extensões" }),
      this.el("html:button", { class: "liz-sp-link", title: "Gerenciar extensões", text: "Gerenciar", onclick: () => { close(); BrowserAddonUI.openAddonsMgr("addons://list/extension"); } })));
    let grid = this.el("html:div", { class: "liz-sp-ext" });
    try {
      let addons = await AddonManager.getAddonsByTypes(["extension"]);
      for (let a of addons.filter(a => a.isActive && !a.hidden && !a.isBuiltin && !a.isSystem)) {
        let b = this.el("html:button", { class: "liz-sp-quick", title: a.name, onclick: () => {
          close();
          let ba = gUnifiedExtensions.browserActionFor(WebExtensionPolicy.getByID(a.id));
          if (ba) {
            ba.triggerAction(window);
          } else {
            BrowserAddonUI.manageAddon(a.id, "unifiedExtensions");
          }
        } }, this.el("html:img", { src: a.iconURL || "chrome://mozapps/skin/extensions/extension.svg" }));
        grid.append(b);
      }
    } catch (e) {
      console.error("Liz: extensoes no painel", e);
    }
    grid.append(qa("chrome://global/skin/icons/plus.svg", "Adicionar extensões", () => openTrustedLinkIn("https://addons.mozilla.org/pt-BR/firefox/", "tab")));
    body.append(grid);
    // configuracoes do site
    body.append(this.el("html:div", { class: "liz-sp-title", text: "Configurações" }));
    let tpOff = false;
    try {
      tpOff = ContentBlockingAllowList.includes(gBrowser.selectedBrowser);
    } catch (e) {}
    body.append(this.el("html:button", { class: "liz-sp-setting", onclick: e => { close(); gProtectionsHandler.showProtectionsPopup({ event: e }); } },
      this.el("html:span", { class: "liz-sp-shield" }, this.el("html:img", { src: "chrome://browser/skin/tracking-protection.svg" })),
      this.el("html:span", { class: "liz-sp-setting-text" },
        this.el("html:b", { text: "Proteção contra rastreamento" }),
        this.el("html:small", { text: tpOff ? "Desativada neste site" : "Ativada" }))));
    let secure = gBrowser.selectedBrowser.currentURI?.schemeIs("https");
    body.append(this.el("html:div", { class: "liz-sp-foot" },
      this.el("html:button", { class: "liz-sp-secure", onclick: e => { close(); gIdentityHandler._openPopup(e); } },
        this.el("html:img", { src: secure ? "chrome://global/skin/icons/security.svg" : "chrome://global/skin/icons/security-broken.svg" }),
        secure ? "Seguro" : "Não seguro"),
      this.el("html:button", { class: "liz-sp-more", title: "Informações da página", onclick: () => { close(); document.getElementById("View:PageInfo")?.doCommand(); } }, "⋯")));
    panel.replaceChildren(body);
    panel.openPopup(anchor, "bottomright topright", 0, 4, false, false, event);
  },

  openFolderMenu(group, event) {
    let p = document.getElementById("liz-folder-menu");
    p.replaceChildren();
    this.menuItem(p, group.collapsed ? "Abrir pasta" : "Fechar pasta", () => (group.collapsed = !group.collapsed));
    this.menuItem(p, "Nova aba nesta pasta", () => {
      let t = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL, { inBackground: false, tabGroup: group });
      this.setSpace(t, this.spaceOf(group.tabs[0]) || this.activeSpaceId);
      if (t.group !== group) {
        gBrowser.moveTabToExistingGroup(t, group);
      }
    });
    this.menuItem(p, "Renomear, cor e mais…", () => gBrowser.tabGroupMenu.openEditModal(group));
    this.sep(p);
    let mv = this.submenu(p, "Mover pasta para o espaço");
    let cur = this.spaceOf(group.tabs[0]);
    for (let s of this.spaces) {
      this.menuItem(mv, s.name, () => this.moveGroupToSpace(group, s.id), { ...this.spaceItemAttrs(s), type: "radio", checked: s.id === cur });
    }
    this.menuItem(mv, "Novo espaço…", () => {
      let before = this.spaces.map(s => s.id);
      this.addSpace();
      let added = this.spaces.find(s => !before.includes(s.id));
      if (added) {
        this.moveGroupToSpace(group, added.id);
      }
    });
    this.menuItem(p, "Mover pasta para cima", () => this.moveGroup(group, -1));
    this.menuItem(p, "Mover pasta para baixo", () => this.moveGroup(group, 1));
    this.sep(p);
    this.menuItem(p, "Desfazer pasta (manter as abas)", () => gBrowser.ungroupTabs?.(group) ?? group.ungroupTabs());
    let empty = group.tabs.every(t => this.isFolderKeeper(t));
    this.menuItem(p, empty ? "Excluir pasta" : "Excluir pasta e fechar as abas", () => {
      let real = group.tabs.filter(t => !this.isFolderKeeper(t));
      if (real.length && !Services.prompt.confirm(window, "Excluir pasta", `Excluir a pasta "${group.label || "Pasta"}" e fechar ${real.length} aba(s)?`)) {
        return;
      }
      gBrowser.removeTabGroup(group);
    });
    p.openPopupAtScreen(event.screenX, event.screenY, true, event);
  },
  moveGroup(group, delta) {
    // pastas e abas visiveis do mesmo espaco, na ordem da barra
    let items = [];
    for (let t of gBrowser.visibleTabs) {
      if (t.pinned) {
        continue;
      }
      let unit = t.group || t;
      if (!items.includes(unit)) {
        items.push(unit);
      }
    }
    let i = items.indexOf(group);
    let target = items[i + delta];
    if (!target) {
      return;
    }
    let targetEl = target.tabs ? target.tabs[delta < 0 ? 0 : target.tabs.length - 1] : target;
    if (delta < 0) {
      gBrowser.moveTabBefore(group, targetEl.group || targetEl);
    } else {
      gBrowser.moveTabAfter(group, targetEl.group || targetEl);
    }
  },

  // seta do espaco: esconde (ou mostra) as pastas do espaco; a pasta da aba aberta continua visivel
  toggleAllFolders() {
    let list = this.spaces;
    let s = list.find(x => x.id === this.activeSpaceId);
    if (!s) {
      return;
    }
    s.folded = !s.folded;
    this.spaces = list;
    this.applyFold();
  },
  applyFold() {
    let folded = !!this.activeSpace?.folded;
    document.documentElement.toggleAttribute("liz-space-folded", folded);
    document.getElementById("liz-space-header")?.toggleAttribute("collapsed", folded);
    let chev = document.getElementById("liz-space-chev");
    chev?.setAttribute("title", folded ? "Mostrar as pastas do espaço" : "Esconder as pastas do espaço");
  },

  renderSpaceUI() {
    let s = this.activeSpace;
    let name = document.getElementById("liz-space-name");
    if (!name || !s) {
      return;
    }
    name.textContent = s.name;
    document.getElementById("liz-space-icon").style.background = s.color;
    document.documentElement.style.setProperty("--liz-space-color", s.color);
    let footer = document.getElementById("liz-space-footer");
    this.safe("topAccount", () => this.renderTopAccount());
    this.applyFold();
    footer.replaceChildren(
      document.documentElement.hasAttribute("liz-winctl") ? "" : this.safe("account", () => this.accountButton()) || "",
      this.el("html:div", { class: "liz-dots", hidden: this.spaces.length < 2 }, ...this.spaces.map((sp, i) => {
        let b = this.el(
          "html:button",
          {
            class: "liz-space-dot",
            title: `${sp.name} (Alt+${i + 1})`,
            selected: sp.id === s.id,
            onclick: () => this.switchSpace(sp.id),
          },
          this.el("html:span", { class: "liz-space-sq" })
        );
        b.firstChild.style.background = sp.color;
        b.addEventListener("contextmenu", e => {
          e.preventDefault();
          e.stopPropagation();
          if (sp.id !== this.activeSpaceId) {
            this.switchSpace(sp.id);
          }
          this.openSpaceMenu(b, e);
        });
        // soltar abas em cima de um espaco move a aba para ele
        b.addEventListener("dragover", e => {
          if (e.dataTransfer.types.includes("application/x-moz-tabbrowser-tab")) {
            e.preventDefault();
            b.setAttribute("dragover", "");
          }
        });
        b.addEventListener("dragleave", () => b.removeAttribute("dragover"));
        b.addEventListener("drop", e => {
          b.removeAttribute("dragover");
          let tab = e.dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0);
          if (tab && tab.ownerGlobal === window) {
            e.preventDefault();
            e.stopPropagation();
            let unit = tab.group && tab.group.tabs.length ? [...tab.group.tabs] : gBrowser.selectedTabs.includes(tab) ? gBrowser.selectedTabs : [tab];
            this.moveTabsToSpace(unit, sp.id);
          }
        });
        return b;
      })),
      this.el("html:button", { class: "liz-space-dot liz-add liz-foot-btn", title: "Novo…", onclick: e => this.openPlusMenu(e.currentTarget) },
        this.el("html:img", { src: "chrome://global/skin/icons/plus.svg" }))
    );
    footer.prepend(this.libraryButton());
  },

  // ------------------------------------------------------------------ menu de contexto da aba
  extendTabContextMenu() {
    let menu = document.getElementById("tabContextMenu");
    if (!menu) {
      return;
    }
    let sep = this.el("menuseparator", { id: "liz-tab-sep" });
    let ess = this.el("menuitem", { id: "liz-tab-essential" });
    ess.addEventListener("command", () => {
      let tabs = TabContextMenu.contextTabs || [TabContextMenu.contextTab];
      let pin = !tabs[0].pinned;
      for (let t of tabs) {
        if (pin) {
          gBrowser.pinTab(t);
        } else {
          gBrowser.unpinTab(t);
          this.setSpace(t, this.activeSpaceId);
        }
      }
    });
    let mv = this.el("menu", { id: "liz-tab-move-space", label: "Mover para o espaço" });
    let mvp = this.el("menupopup");
    mv.append(mvp);
    let fold = this.el("menuitem", { id: "liz-tab-new-folder", label: "Criar pasta com esta aba" });
    fold.addEventListener("command", () => {
      let tabs = (TabContextMenu.contextTabs || [TabContextMenu.contextTab]).filter(t => !t.pinned);
      if (tabs.length) {
        gBrowser.addTabGroup(tabs, { label: "Nova pasta", color: "purple" })?.classList.add("liz-folder");
      }
    });
    menu.prepend(ess, mv, fold, sep);
    menu.addEventListener("popupshowing", e => {
      if (e.target !== menu) {
        return;
      }
      let tab = TabContextMenu.contextTab;
      ess.setAttribute("label", tab?.pinned ? "Remover dos Essenciais" : "Adicionar aos Essenciais");
      mv.hidden = !tab || tab.pinned;
      fold.hidden = !tab || tab.pinned || !!tab.group;
      mvp.replaceChildren();
      if (tab && !tab.pinned) {
        let cur = this.spaceOf(tab);
        for (let s of this.spaces) {
          this.menuItem(mvp, s.name, () => this.moveTabsToSpace(TabContextMenu.contextTabs || [tab], s.id), {
            ...this.spaceItemAttrs(s),
            type: "radio",
            checked: s.id === cur,
          });
        }
      }
    });
  },

  // ------------------------------------------------------------------ botao direito na area vazia da barra lateral
  extendToolbarContextMenu() {
    let menu = document.getElementById("toolbar-context-menu");
    if (!menu || document.getElementById("liz-ctx-new-folder")) {
      return;
    }
    let folder = this.el("menuitem", { id: "liz-ctx-new-folder", label: "Nova pasta", class: "menuitem-iconic", image: this.pxIcon("folder") });
    folder.addEventListener("command", () => this.newFolder());
    let space = this.el("menuitem", { id: "liz-ctx-new-space", label: "Novo espaço", class: "menuitem-iconic", image: this.pxIcon("plus") });
    space.addEventListener("command", () => this.addSpace());
    let sep = this.el("menuseparator", { id: "liz-ctx-sep" });
    menu.prepend(folder, space, sep);
    menu.addEventListener("popupshowing", e => {
      if (e.target !== menu) {
        return;
      }
      let node = menu.triggerNode;
      let inTabs = !!node?.closest?.("#vertical-tabs, #tabbrowser-tabs, sidebar-main");
      folder.hidden = space.hidden = sep.hidden = !inTabs || PrivateBrowsingUtils.isWindowPrivate(window);
    });
  },

  // ------------------------------------------------------------------ barra de endereco na lateral
  placeUrlbar() {
    let want = Services.prefs.getBoolPref("liz.urlbar.inSidebar", true) && Services.prefs.getBoolPref("sidebar.verticalTabs", false);
    let nav = document.getElementById("nav-bar");
    let vtabs = document.getElementById("vertical-tabs");
    let toolbox = document.getElementById("navigator-toolbox");
    if (!nav || !vtabs || !toolbox) {
      return;
    }
    let target = document.getElementById("nav-bar-customization-target");
    if (want && nav.parentNode !== vtabs) {
      this._navNext = nav.nextSibling;
      vtabs.prepend(nav);
      // o Firefox forca [flex="1"] com !important: sem isso a barra fica espremida
      if (target?.getAttribute("flex")) {
        this._targetFlex = target.getAttribute("flex");
        target.removeAttribute("flex");
      }
      document.documentElement.setAttribute("liz-urlbar-sidebar", "true");
    } else if (!want && nav.parentNode === vtabs) {
      toolbox.insertBefore(nav, this._navNext && this._navNext.parentNode === toolbox ? this._navNext : document.getElementById("PersonalToolbar"));
      if (target && this._targetFlex) {
        target.setAttribute("flex", this._targetFlex);
      }
      document.documentElement.removeAttribute("liz-urlbar-sidebar");
    }
    this.placeWindowControls();
    this.safe("topIcons", () => this.placeTopIcons());
    gURLBar?.updateLayoutBreakout?.();
  },

  // Abas na horizontal: conta, extensoes e o menu (que ficavam na barra de endereco, embaixo a direita)
  // sobem para a fileira das abas, ao lado da Biblioteca. Na vertical voltam para o lugar delas.
  // 1.4.4: VPN embutida do Firefox. O botao original fica escondido no menu de sobra na barra
  // lateral, entao o Liz poe um botao proprio ao lado do botao da barra (ou nos icones de cima na
  // horizontal) que abre o mesmo painel e mostra se ela esta ligada.
  initVpnButton() {
    if (!Services.prefs.getBoolPref("browser.ipProtection.enabled", false) || document.getElementById("liz-vpn-button")) {
      return;
    }
    let btn = this.el("toolbarbutton", { id: "liz-vpn-button", class: "toolbarbutton-1", tooltiptext: "VPN do Liz", label: "VPN" });
    btn.addEventListener("command", () => {
      try {
        PanelUI.showSubView("PanelUI-ipprotection", btn);
      } catch (e) {
        console.error("Liz: VPN", e);
      }
    });
    let sync = () => {
      let src = document.getElementById("ipprotection-button");
      btn.toggleAttribute("vpn-on", !!src?.classList.contains("ipprotection-on") || !!src?.classList.contains("ipprotection-included") || !!src?.classList.contains("ipprotection-excluded"));
      btn.toggleAttribute("vpn-error", !!src?.classList.contains("ipprotection-error") || !!src?.classList.contains("ipprotection-network-error"));
      if (src && !btn._lizObserved) {
        btn._lizObserved = true;
        new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ["class"] });
      }
    };
    let place = () => {
      let horizontal = !Services.prefs.getBoolPref("sidebar.verticalTabs", false);
      if (horizontal) {
        let box = document.getElementById("liz-top-icons");
        box?.insertBefore(btn, document.getElementById("PanelUI-button")?.parentNode === box ? document.getElementById("PanelUI-button") : null);
      } else {
        let sb = document.getElementById("sidebar-button");
        sb?.after(btn);
      }
      sync();
    };
    place();
    Services.prefs.addObserver("sidebar.verticalTabs", () => setTimeout(place, 50));
    setTimeout(sync, 2000);
  },
  TOP_ICONS: ["fxa-toolbar-menu-button", "unified-extensions-button", "PanelUI-button"],
  placeTopIcons() {
    let horizontal = !Services.prefs.getBoolPref("sidebar.verticalTabs", false);
    let tabsBar = document.getElementById("TabsToolbar");
    let items = tabsBar?.querySelector(":scope > .toolbar-items");
    if (!items) {
      return;
    }
    let box = document.getElementById("liz-top-icons");
    if (!box) {
      box = this.el("hbox", { id: "liz-top-icons", align: "center" });
      items.after(box);
    }
    this._topIconHome ||= new Map();
    for (let id of this.TOP_ICONS) {
      let node = document.getElementById(id);
      if (!node) {
        continue;
      }
      if (horizontal && node.parentNode !== box) {
        this._topIconHome.set(id, { parent: node.parentNode, next: node.nextSibling });
        box.append(node);
      } else if (!horizontal && node.parentNode === box) {
        let home = this._topIconHome.get(id);
        if (home?.parent?.isConnected) {
          home.parent.insertBefore(node, home.next?.parentNode === home.parent ? home.next : null);
        }
      }
    }
    box.hidden = !horizontal;
    // o Firefox recoloca alguns botoes (a conta, principalmente) quando o layout muda ou a conta
    // atualiza: sempre que ele mexer num deles, a gente leva de volta para cima.
    if (!this._topIconListener) {
      this._topIconListener = {
        onWidgetAfterDOMChange: node => {
          if (node?.ownerGlobal === window && this.TOP_ICONS.includes(node.id)) {
            setTimeout(() => this.safe("topIcons", () => this.placeTopIcons()), 0);
          }
        },
      };
      CustomizableUI.addListener(this._topIconListener);
      window.addEventListener("unload", () => CustomizableUI.removeListener(this._topIconListener), { once: true });
    }
    if (horizontal) {
      clearTimeout(this._topIconTimer);
      this._topIconTimer = setTimeout(() => {
        let fxa = document.getElementById("fxa-toolbar-menu-button");
        if (fxa && fxa.parentNode !== box && !Services.prefs.getBoolPref("sidebar.verticalTabs", false)) {
          this.safe("topIcons", () => this.placeTopIcons());
        }
      }, 1500);
    }
  },

  // ------------------------------------------------------------------ botoes da janela (canto superior direito)
  // Com a barra de endereco na lateral, minimizar/maximizar/fechar vao para o canto superior direito:
  // "fixed" = sempre visiveis numa faixa acima da pagina; "hover" = aparecem ao passar o mouse.
  placeWindowControls() {
    let nav = document.getElementById("nav-bar");
    let box = this._winBox || nav?.querySelector(":scope > .titlebar-buttonbox-container");
    if (!box) {
      return;
    }
    this._winBox = box;
    let root = document.documentElement;
    let inSide = root.hasAttribute("liz-urlbar-sidebar");
    let holder = document.getElementById("liz-winctl");
    if (inSide) {
      if (!holder) {
        holder = this.el("html:div", { id: "liz-winctl" });
        let drag = this.el("html:div", { id: "liz-titlebar-drag" });
        root.append(drag, holder);
      }
      if (box.parentNode !== holder) {
        holder.append(box);
      }
      // a barra do topo comeca onde a pagina comeca (nao cobre a barra lateral)
      if (!this._contentObs) {
        let tabbox = document.getElementById("tabbrowser-tabbox");
        let update = () => {
          root.style.setProperty("--liz-content-left", Math.round(tabbox.getBoundingClientRect().left) + "px");
          // modo compacto: a lateral aberta passa por cima da pagina; a barra do topo comeca depois dela
          let sm = document.querySelector("sidebar-main");
          root.style.setProperty("--liz-sidebar-right", Math.round(sm && !sm.hidden ? sm.getBoundingClientRect().right : 0) + "px");
          // 1.3: borda direita da lateral sem contar o deslize do modo compacto (offset* ignora transform)
          let sc = document.getElementById("sidebar-container");
          root.style.setProperty("--liz-sidebar-w", (sc ? sc.offsetLeft + sc.offsetWidth : 0) + "px");
        };
        this._contentObs = new ResizeObserver(update);
        this._contentObs.observe(tabbox);
        this._contentObs.observe(document.querySelector("sidebar-main") || tabbox);
        let sc = document.getElementById("sidebar-container");
        if (sc) {
          this._contentObs.observe(sc);
        }
        update();
      }
      root.setAttribute("liz-winctl", Services.prefs.getStringPref("liz.windowControls", "hover") === "hover" ? "hover" : "fixed");
      this.renderSpaceUI();
    } else {
      if (nav && box.parentNode !== nav) {
        nav.append(box);
      }
      root.removeAttribute("liz-winctl");
      this.renderSpaceUI();
    }
  },
  // foto da conta no canto superior direito, antes dos botoes da janela (com uma linha entre eles)
  renderTopAccount() {
    let holder = document.getElementById("liz-winctl");
    if (!holder) {
      return;
    }
    let old = holder.querySelector(".liz-top-account");
    // 1.2.1: o usuario pediu para tirar o avatar do canto (a conta continua no menu ⋯)
    if (!Services.prefs.getBoolPref("liz.topAccount", false) || !document.documentElement.hasAttribute("liz-winctl")) {
      old?.remove();
      return;
    }
    let wrap = this.el("html:div", { class: "liz-top-account" }, this.accountButton(), this.el("html:span", { class: "liz-winctl-sep" }));
    if (old) {
      old.replaceWith(wrap);
    } else {
      holder.prepend(wrap);
    }
  },

  // ------------------------------------------------------------------ eventos
  handleEvent(e) {
    switch (e.type) {
      case "TabOpen": {
        let tab = e.target;
        if (!tab.pinned && !tab.getAttribute("liz-space")) {
          // uma aba aberta a partir de outra fica no espaco da aba de origem
          let opener = tab.openerTab || (e.detail?.adoptedTab ? null : null);
          let id = opener && !opener.pinned && opener.getAttribute("liz-space") ? opener.getAttribute("liz-space") : this.activeSpaceId;
          this.setSpace(tab, id);
        }
        break;
      }
      case "SSTabRestoring": {
        let tab = e.target;
        tab.removeAttribute("liz-space");
        let id = this.spaceOf(tab);
        if (!tab.pinned && id !== this.activeSpaceId && !tab.selected) {
          gBrowser.hideTab(tab, "liz-space");
        }
        this.scheduleRefresh();
        break;
      }
      case "TabSelect": {
        let tab = e.target;
        if (!tab.pinned) {
          let id = this.spaceOf(tab);
          if (id !== this.activeSpaceId) {
            // ex.: aba escolhida pela lista de todas as abas ou pela barra de endereco
            this.switchSpace(id, { focus: false });
          }
        }
        break;
      }
      case "TabUnpinned":
        this.setSpace(e.target, this.activeSpaceId);
        break;
      case "TabGrouped":
      case "TabGroupCreate":
      case "TabUngrouped":
      case "TabGroupRemoved":
        this.scheduleRefresh();
        break;
      case "keydown":
        if (this.zenShortcut(e)) {
          break;
        }
        if (e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && e.code === "KeyT" && Services.prefs.getBoolPref("liz.palette.ctrlT", true)) {
          // Ctrl+T abre a paleta (como no Liz WebView2); Enter abre numa aba nova
          e.preventDefault();
          e.stopPropagation();
          this.openPalette("new");
        } else if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && /^Digit[1-9]$/.test(e.code)) {
          let s = this.spaces[Number(e.code.slice(5)) - 1];
          if (s) {
            e.preventDefault();
            e.stopPropagation();
            this.switchSpace(s.id);
          }
        } else if (e.ctrlKey && e.altKey && !e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          let list = this.spaces;
          let i = list.findIndex(s => s.id === this.activeSpaceId);
          let n = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
          e.preventDefault();
          this.switchSpace(n.id);
        }
        break;
      case "contextmenu": {
        // botao direito no nome de uma pasta: menu do Liz (mover para outro espaco, etc.)
        let label = e.composedTarget?.closest?.(".tab-group-label") || e.target.closest?.(".tab-group-label");
        let group = label?.closest("tab-group");
        if (group && gBrowser.tabContainer.verticalMode) {
          e.preventDefault();
          e.stopPropagation();
          this.openFolderMenu(group, e);
        }
        break;
      }
    }
  },
  scheduleRefresh() {
    if (this._refreshPending) {
      return;
    }
    this._refreshPending = true;
    requestAnimationFrame(() => {
      this._refreshPending = false;
      this.refreshGroups();
    });
  },
  observe(subject, topic, data) {
    if (topic !== "nsPref:changed") {
      return;
    }
    if (data === "liz.ui.logo") {
      this.applyLogo();
    } else if (data === "browser.shell.customIcon.id") {
      // escolhido em Configuracoes > Aparencia > Mais icones
      let id = Services.prefs.getStringPref(data, "") || "default";
      let key = id === "default" ? "cube" : id;
      if ((key === "cube" || this.ICONS[key] || key === "pride") && Services.prefs.getStringPref("liz.ui.logo", "cube") !== key) {
        Services.prefs.setStringPref("liz.ui.logo", key);
        if (this === window.LizBrowser && Services.wm.getMostRecentWindow("navigator:browser") === window) {
          this.updateWindowsShortcutIcons(key);
        }
      }
    } else if (data === "liz.ui.color") {
      // escolhida em Configuracoes > Aparencia > Cor do Liz (ou na introducao): pinta todos os espacos
      let c = Services.prefs.getStringPref(data, "");
      let list = this.spaces;
      if (c && list.some(s => s.color !== c)) {
        list.forEach(s => (s.color = c));
        this.spaces = list;
      }
      this.renderSpaceUI();
    } else if (data === "liz.spaces") {
      this.renderSpaceUI();
    } else if (data === "liz.windowControls") {
      this.placeWindowControls();
    } else if (data === "liz.urlbar.inSidebar" || data === "sidebar.verticalTabs") {
      this.placeUrlbar();
    }
  },

  // 1.4.4: os sites veem o Liz como um Firefox comum (como o Zen faz). Com o "Liz/x" no fim do
  // user agent, o Google as vezes mandava a versao antiga e simples da pagina.
  setFirefoxUserAgent() {
    let def = Services.prefs.getDefaultBranch("");
    if (Services.prefs.prefHasUserValue("general.useragent.override") || def.getStringPref("general.useragent.override", "")) {
      return;
    }
    let ua = Cc["@mozilla.org/network/protocol;1?name=http"].getService(Ci.nsIHttpProtocolHandler).userAgent;
    let clean = ua.replace(/\s+Liz\/[0-9.]+\s*$/, "");
    if (clean !== ua && /Firefox\/[0-9.]+$/.test(clean)) {
      def.setStringPref("general.useragent.override", clean);
    }
  },

  async init() {
    this.safe("userAgent", () => this.setFirefoxUserAgent());
    // perfil novo (nenhum espaco salvo ainda): mostra a introducao
    this._freshProfile = !Services.prefs.prefHasUserValue("liz.spaces");
    if (!Services.prefs.getBoolPref("liz.ui.enabled", true) || !window.toolbar.visible) {
      return;
    }
    // liz.js roda antes do onload da janela: espera o fim da inicializacao do navegador
    await new Promise(resolve => {
      if (window.gBrowserInit?.delayedStartupFinished) {
        resolve();
        return;
      }
      let obs = subject => {
        if (subject === window) {
          Services.obs.removeObserver(obs, "browser-delayed-startup-finished");
          resolve();
        }
      };
      Services.obs.addObserver(obs, "browser-delayed-startup-finished");
    });
    if (window.closed) {
      return;
    }
    document.documentElement.setAttribute("liz", "true");
    this.safe("buildUI", () => this.buildUI());
    this.safe("placeUrlbar", () => this.placeUrlbar());
    this.safe("tabContextMenu", () => this.extendTabContextMenu());
    this.safe("toolbarContextMenu", () => this.extendToolbarContextMenu());
    this.safe("zen", () => this.buildZenBits());
    this.safe("compact", () => this.initCompact());
    this.safe("library", () => this.initLibrary());
    this.safe("dragImage", () => this.initFolderDragImage());
    this.safe("zenFeatures", () => this.initZenFeatures());
    this.safe("vpn", () => setTimeout(() => this.initVpnButton(), 300));
    // icone escolhido diferente do cubo: confere os atalhos do Windows uma vez por sessao
    this.safe("shortcutIcons", () => {
      if (!Services.prefs.getStringPref("liz.ui.logo", "cube").startsWith("cube") && !LizBrowser._shortcutsChecked) {
        let wins = [...Services.wm.getEnumerator("navigator:browser")];
        if (wins.length === 1) {
          this.updateWindowsShortcutIcons();
        }
      }
    });
    for (let ev of ["TabOpen", "TabSelect", "SSTabRestoring", "TabUnpinned", "TabGrouped", "TabUngrouped", "TabGroupCreate", "TabGroupRemoved"]) {
      gBrowser.tabContainer.addEventListener(ev, this);
    }
    window.addEventListener("keydown", this, true);
    window.addEventListener("contextmenu", this, true);
    this.safe("tools", () => this.initTools());
    for (let p of ["liz.ui.logo", "liz.ui.color", "liz.spaces", "liz.urlbar.inSidebar", "sidebar.verticalTabs", "liz.windowControls", "browser.shell.customIcon.id"]) {
      Services.prefs.addObserver(p, this);
    }
    window.addEventListener("unload", () => {
      for (let p of ["liz.ui.logo", "liz.ui.color", "liz.spaces", "liz.urlbar.inSidebar", "sidebar.verticalTabs", "liz.windowControls", "browser.shell.customIcon.id"]) {
        Services.prefs.removeObserver(p, this);
      }
    }, { once: true });

    // espera a sessao anterior ser restaurada antes de mexer nas abas
    await SessionStore.promiseAllWindowsRestored;
    if (window.closed) {
      return;
    }
    // o Liz sempre abre maximizado (janelas pop-up, sem barra de ferramentas, ficam como estao)
    this.safe("maximize", () => {
      if (window.toolbar.visible && window.windowState === window.STATE_NORMAL) {
        window.maximize();
      }
    });
    this.safe("dropNewsSpace", () => this.dropNewsSpace());
    this.safe("folderKeeper", () => this.initFolderKeeper());
    this.safe("spaces", () => {
      // so a primeira janela usa o espaco salvo; as outras tambem, o que e o esperado
      for (let t of gBrowser.tabs) {
        t.removeAttribute("liz-space");
      }
      this.switchSpace(this.activeSpaceId, { focus: true });
    });
    let first = BrowserWindowTracker.getOrderedWindows({ private: false }).length <= 1;
    if (first) {
      this.safe("essentials", () => this.seedEssentials());
      setTimeout(() => this.refreshEssentialIcons(), 1500);
      this.safe("updates", () => this.ensureUpdates());
      this.safe("updater", () => this.startUpdater());
      this.safe("intro", () => this.maybeIntro());
    }
    this.safe("sync", () => this.initSync());
    this.safe("autoUnload", () => this.startAutoUnload());
    this._ready = true;
  },
};

// ==================================================================== ferramentas 1.1
// botao de conta com foto, botao "−" para pôr a aba em repouso, paleta de comandos
// e atualizador automatico (igual ao do Liz WebView2).
Object.assign(LizBrowser, {
  initTools() {
    // "−" em cada aba (aparece ao passar o mouse)
    for (let t of gBrowser.tabs) {
      this.addUnloadButton(t);
    }
    gBrowser.tabContainer.addEventListener("TabOpen", e => this.addUnloadButton(e.target));
    // foto da conta muda quando entra/sai da conta
    let obs = () => this.renderSpaceUI();
    Services.obs.addObserver(obs, "sync-ui-state:update");
    window.addEventListener("unload", () => Services.obs.removeObserver(obs, "sync-ui-state:update"), { once: true });
  },

  // ------------------------------------------------------------------ conta (foto, como no Zen)
  accountButton() {
    let state = typeof UIState !== "undefined" ? UIState.get() : {};
    let signed = state.status === UIState.STATUS_SIGNED_IN;
    let name = state.displayName || state.email || "";
    let b = this.el("html:button", {
      id: "liz-account-button",
      class: "liz-space-dot liz-account",
      status: state.status || "not_configured",
      title: signed ? `Conta: ${name}\nSincronizando seus dados` : state.status === "login_failed" || state.status === "not_verified" ? "Conta: precisa entrar de novo" : "Entrar na conta para salvar e sincronizar seus dados",
    });
    b.addEventListener("click", e => {
      try {
        if (state.status === "not_configured") {
          gSync.openFxAEmailFirstPage("liz_sidebar");
        } else {
          gSync.toggleAccountPanel(b, e);
        }
      } catch (err) {
        console.error("Liz: conta", err);
        openPreferences("paneSync");
      }
    });
    return b;
  },

  // ------------------------------------------------------------------ "−": pôr aba em repouso
  addUnloadButton(tab) {
    if (!tab || tab.querySelector(".liz-unload-button")) {
      return;
    }
    let close = tab.querySelector(".tab-close-button");
    if (!close) {
      return;
    }
    let b = this.el("html:span", { class: "liz-unload-button", title: "Pôr em repouso (libera memória)", role: "button" });
    for (let ev of ["mousedown", "mouseup", "dblclick"]) {
      b.addEventListener(ev, e => e.stopPropagation());
    }
    b.addEventListener("click", e => {
      e.stopPropagation();
      e.preventDefault();
      this.unloadTab(tab);
    });
    close.before(b);
  },
  // abas paradas ha um tempo vao para o repouso sozinhas (como no Zen), para liberar memoria.
  // liz.tabs.autoUnloadMinutes: minutos sem usar a aba (0 desliga). Ficam de fora a aba na tela,
  // as fixadas/Essenciais (Discord avisa de mensagens), as que tocam som ou usam camera/microfone
  // e as que pedem para nao sair (formulario sem salvar).
  startAutoUnload() {
    let tick = () => {
      let min = Services.prefs.getIntPref("liz.tabs.autoUnloadMinutes", 15);
      if (min <= 0 || window.closed) {
        return;
      }
      let limit = Date.now() - min * 60000;
      for (let t of gBrowser.tabs) {
        if (t.selected || t.pinned || t.closing || t.hasAttribute("pending") || t.hasAttribute("visuallyselected") ||
            t.hasAttribute("soundplaying") || t.hasAttribute("pictureinpicture") || t.hasAttribute("liz-glance") ||
            t._sharingState?.webRTC || !t.linkedPanel || (t.lastAccessed || Date.now()) > limit) {
          continue;
        }
        try {
          gBrowser.discardBrowser(t);
        } catch (e) {}
      }
    };
    let timer = setInterval(tick, 60000);
    window.addEventListener("unload", () => clearInterval(timer), { once: true });
  },
  unloadTab(tab) {
    if (tab.hasAttribute("pending") || tab.pinned) {
      return;
    }
    if (tab.selected) {
      // a aba na tela nao pode ser descarregada: vai para a vizinha primeiro
      let tabs = gBrowser.visibleTabs.filter(t => !t.pinned && t !== tab);
      let i = gBrowser.visibleTabs.indexOf(tab);
      let next = tabs.find(t => gBrowser.visibleTabs.indexOf(t) > i) || tabs[tabs.length - 1];
      if (!next) {
        next = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL);
        this.setSpace(next, this.spaceOf(tab));
      }
      gBrowser.selectedTab = next;
    }
    setTimeout(() => {
      try {
        gBrowser.discardBrowser(tab, { forceDiscard: true });
      } catch (e) {
        console.error("Liz: repouso", e);
      }
    }, 50);
  },

  // ------------------------------------------------------------------ funcoes do Zen (1.3)
  // Atalhos, espiada (Glance), renomear aba, voltar a aba fixada ao endereco original, controle de midia.
  // 1.3: a lista que aparece ao passar o mouse numa pasta fechada ganha pesquisa e "ha quanto tempo", como no Zen
  timeAgo(ms) {
    if (!ms) {
      return "";
    }
    let rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
    let s = Math.round((ms - Date.now()) / 1000);
    for (let [unit, n] of [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]]) {
      if (Math.abs(s) >= n) {
        return rtf.format(Math.round(s / n), unit);
      }
    }
    return "agora";
  },
  initFolderPreview() {
    // o painel pode ser criado depois da janela: monta a pesquisa na primeira vez que ele abre
    window.addEventListener("popupshowing", e => {
      if (e.target.id === "tabgroup-preview-panel") {
        this.safe("folderPreviewBuild", () => this.buildFolderPreview(e.target));
        e.target._lizRender?.();
      }
    }, true);
    let panel = document.getElementById("tabgroup-preview-panel");
    if (panel) {
      this.buildFolderPreview(panel);
    }
  },
  buildFolderPreview(panel) {
    if (panel.querySelector("#liz-gp")) {
      return;
    }
    let input = this.el("html:input", { id: "liz-gp-input", spellcheck: "false", autocomplete: "off" });
    let list = this.el("html:div", { id: "liz-gp-list" });
    let box = this.el("html:div", { id: "liz-gp" }, this.el("html:div", { id: "liz-gp-head" }, this.el("html:span", { id: "liz-gp-glass" }), input), list);
    panel.prepend(box);
    let group = () => panel.anchorNode?.closest?.("tab-group") || null;
    let rows = [];
    let open = tab => {
      panel.hidePopup();
      gBrowser.selectedTab = tab;
    };
    let render = () => {
      let g = group();
      if (!g) {
        return;
      }
      input.placeholder = `Pesquisar em ${g.label || "pasta"}…`;
      let q = input.value.trim().toLowerCase();
      rows = g.tabs.filter(t => !this.isFolderKeeper(t)).filter(t => !q || t.label.toLowerCase().includes(q) || this.tabUrl(t).toLowerCase().includes(q));
      list.replaceChildren(...rows.map(t => {
        let img = this.el("html:img", { class: "liz-gp-ico", src: t.getAttribute("image") || "page-icon:" + this.tabUrl(t) });
        img.addEventListener("error", () => (img.src = this.palIcon("globe")), { once: true });
        let row = this.el("html:div", { class: "liz-gp-row", title: t.label }, img,
          this.el("html:div", { class: "liz-gp-text" },
            this.el("html:span", { class: "liz-gp-title", text: t.label }),
            this.el("html:span", { class: "liz-gp-sub", text: [t.selected ? "aberta agora" : this.timeAgo(t.lastAccessed), g.label].filter(Boolean).join(" • ") })));
        row.toggleAttribute("selected", t.selected);
        row.addEventListener("click", () => open(t));
        return row;
      }));
      if (!rows.length) {
        list.append(this.el("html:div", { class: "liz-gp-empty", text: "Nenhuma aba encontrada" }));
      }
    };
    panel._lizRender = () => {
      input.value = "";
      render();
    };
    panel.addEventListener("TabGroupPreviewUpdated", render);
    input.addEventListener("input", render);
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter" && rows[0]) {
        open(rows[0]);
      } else if (e.key === "Escape") {
        panel.hidePopup();
      }
    });
  },
  // 1.3: o botao "Nova aba" abre a caixa de pesquisa (paleta), como no Zen
  newTabPalette() {
    if (Services.prefs.getBoolPref("liz.palette.newTabButton", true)) {
      this.openPalette("new");
    } else {
      BrowserCommands.openTab();
    }
  },
  initNewTabButton() {
    window.addEventListener("command", e => {
      // o botao tem command="cmd_newNavigatorTab": o evento chega no <command>, o botao vem no sourceEvent
      let src = e.sourceEvent?.target?.id || e.target?.id;
      if (["vertical-tabs-newtab-button", "tabs-newtab-button", "new-tab-button"].includes(src) && Services.prefs.getBoolPref("liz.palette.newTabButton", true)) {
        e.stopPropagation();
        e.preventDefault();
        this.openPalette("new");
      }
    }, true);
  },
  // 1.3: fechou a aba ativa e o Firefox pulou para um Essencial: em vez de abrir o site do Essencial,
  // vai para outra aba do espaco ou abre uma aba vazia (o Essencial so abre quando o usuario clica nele)
  initNoEssentialFallback() {
    // a aba vazia some sozinha: quando navega vira aba normal; quando outra aba e escolhida, e fechada
    gBrowser.addTabsProgressListener({
      onLocationChange: (browser, webProgress, request, location) => {
        let tab = gBrowser.getTabForBrowser(browser);
        if (tab?.hasAttribute("liz-empty") && webProgress?.isTopLevel && location && location.spec !== "about:blank") {
          tab.removeAttribute("liz-empty");
        }
      },
    });
    gBrowser.tabContainer.addEventListener("TabSelect", e => {
      let prev = e.detail?.previousTab;
      if (prev?.hasAttribute("liz-empty") && !prev.closing && !gBrowser.selectedTab.pinned) {
        setTimeout(() => !prev.closing && prev.isConnected && gBrowser.removeTab(prev, { animate: false }), 0);
      }
    });
    // o Firefox troca a aba selecionada antes de marcar a antiga como "fechando": confere logo depois
    gBrowser.tabContainer.addEventListener("TabSelect", e => {
      let prev = e.detail?.previousTab;
      let sel = gBrowser.selectedTab;
      if (!prev || prev.pinned || prev.hasAttribute("liz-glance") || prev.hasAttribute("liz-empty") || !sel.pinned || sel === prev.owner) {
        return;
      }
      let space = prev.getAttribute("liz-space") || this.activeSpaceId;
      setTimeout(() => {
        if (gBrowser.selectedTab !== sel || !(prev.closing || !prev.isConnected) || space !== this.activeSpaceId) {
          return;
        }
        let rest = gBrowser.tabs
          .filter(t => !t.pinned && !t.closing && t !== prev && !t.hidden && !t.hasAttribute("liz-empty") && !t.group?.collapsed && !t.hasAttribute("liz-glance") && this.spaceOf(t) === space)
          .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
        if (rest[0]) {
          gBrowser.selectedTab = rest[0];
        } else {
          // espaco vazio: uma aba em branco que nao aparece na lista (fechar "Nova aba" nao cria outra visivel)
          let nt = gBrowser.addTrustedTab("about:blank", { inBackground: false });
          nt.setAttribute("liz-empty", "true");
          this.setSpace(nt, space);
        }
      }, 0);
    });
  },
  // 1.4.1: pastas como no Zen: fechar a ultima aba de uma pasta nao apaga a pasta. O Firefox apaga grupos
  // vazios, entao a pasta guarda uma aba escondida (about:blank, sem carregar) ate receber outra aba.
  isFolderKeeper(t) {
    return !!t?.hasAttribute?.("liz-folder-empty");
  },
  addFolderKeeper(group, space) {
    let ph = gBrowser.addTrustedTab("about:blank", { inBackground: true, createLazyBrowser: true, skipAnimation: true, lazyTabTitle: group.label || "Pasta" });
    ph.setAttribute("liz-folder-empty", "true");
    this.safe("setCustomTabValue", () => SessionStore.setCustomTabValue(ph, "liz-folder-empty", "1"));
    this.setSpace(ph, space || this.activeSpaceId);
    gBrowser.moveTabToExistingGroup(ph, group);
    gBrowser.hideTab(ph, "liz-folder");
    // pasta vazia fica fechada, como no Zen: a aba arrastada para cima dela entra e fica guardada la dentro
    group.collapsed = true;
    return ph;
  },
  // 1.4.2: soltar abas em cima de uma pasta fechada coloca as abas dentro dela (e ela continua fechada,
  // como no Zen). O Firefox so faz isso se a aba ficar parada um tempo em cima do nome da pasta.
  initFolderDrop() {
    let TYPE = "application/x-moz-tabbrowser-tab";
    let target = null;
    let mark = g => {
      if (target !== g) {
        target?.querySelector(".tab-group-label-container")?.removeAttribute("liz-drop");
        target = g;
        g?.querySelector(".tab-group-label-container")?.setAttribute("liz-drop", "");
      }
    };
    let folderAt = (x, y) => {
      for (let g of gBrowser.tabGroups || []) {
        if (!g.collapsed || !g.classList.contains("liz-folder") || g.hidden) {
          continue;
        }
        let box = g.querySelector(".tab-group-label-container")?.getBoundingClientRect();
        if (box && box.width && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
          return g;
        }
      }
      return null;
    };
    let dragged = e => {
      let t = e.dataTransfer?.mozGetDataAt?.(TYPE, 0);
      return t && t.localName === "tab" && t.ownerGlobal === window && !t.pinned ? t : null;
    };
    let tc = gBrowser.tabContainer;
    tc.addEventListener("dragover", e => {
      if (!e.dataTransfer?.types?.includes(TYPE)) {
        return;
      }
      let g = folderAt(e.clientX, e.clientY);
      let t = g && dragged(e);
      mark(t && t.group !== g ? g : null);
    }, true);
    let clear = () => mark(null);
    tc.addEventListener("dragleave", e => {
      if (!tc.contains(e.relatedTarget)) {
        clear();
      }
    }, true);
    window.addEventListener("dragend", clear, true);
    tc.addEventListener("drop", e => {
      let g = folderAt(e.clientX, e.clientY);
      let t = g && dragged(e);
      clear();
      if (!t || t.group === g) {
        return;
      }
      let moving = (t._dragData?.movingTabs || (gBrowser.selectedTabs.includes(t) ? gBrowser.selectedTabs : [t])).filter(x => x.localName === "tab" && !x.pinned);
      // deixa o Firefox terminar o arrasto e depois guarda as abas na pasta
      setTimeout(() => {
        if (!g.isConnected) {
          return;
        }
        for (let x of moving) {
          if (!x.closing && x.group !== g) {
            this.setSpace(x, this.spaceOf(g.tabs[0]) || this.activeSpaceId);
            gBrowser.moveTabToExistingGroup(x, g);
          }
        }
        g.collapsed = true;
      }, 0);
    }, true);
  },
  // 1.4.2: como no Zen, as pastas ficam em cima e as abas soltas embaixo, depois do "Nova aba".
  // A aba nova (Ctrl+T, "Nova aba", pesquisa) vai para o fim da lista, nunca para dentro de uma pasta.
  initZenOrder() {
    gBrowser.tabContainer.addEventListener("TabOpen", e => {
      let t = e.target;
      if (!this._looseTabAt || performance.now() - this._looseTabAt > 2000) {
        return;
      }
      this._looseTabAt = 0;
      setTimeout(() => {
        if (t.closing || !t.isConnected || t.pinned) {
          return;
        }
        if (t.group) {
          gBrowser.ungroupTab(t);
        }
        gBrowser.moveTabToEnd(t);
      }, 0);
    });
    let pending = false;
    let sort = () => {
      pending = false;
      let tabs = gBrowser.tabs.filter(t => !t.pinned && !t.closing);
      let firstLoose = tabs.find(t => !t.group);
      if (!firstLoose) {
        return;
      }
      let idx = tabs.indexOf(firstLoose);
      // pastas que ficaram depois de uma aba solta sobem para antes dela, na mesma ordem
      let late = [];
      for (let t of tabs.slice(idx)) {
        if (t.group && !late.includes(t.group)) {
          late.push(t.group);
        }
      }
      for (let g of late) {
        if (g.isConnected) {
          gBrowser.moveTabBefore(g, firstLoose);
        }
      }
    };
    let queue = () => {
      if (!pending) {
        pending = true;
        setTimeout(sort, 120);
      }
    };
    for (let type of ["TabOpen", "TabMove", "TabGroupCreate", "TabGrouped", "TabUngrouped", "SSTabRestored"]) {
      gBrowser.tabContainer.addEventListener(type, queue);
    }
    queue();
  },
  // 1.4.3: arrastar a borda da barra lateral para a esquerda deixava ela "recolhida" (modo de icones do
  // Firefox), que no Liz nao mostra nada: a barra sumia e nao tinha como voltar. Agora ela nunca recolhe,
  // e se ja estiver recolhida (sessao salva assim) volta aberta.
  initSidebarGuard() {
    let sm = document.querySelector("sidebar-main");
    if (!sm) {
      return;
    }
    let fix = () => {
      if (sm.hasAttribute("expanded") || !Services.prefs.getBoolPref("sidebar.verticalTabs", false)) {
        return;
      }
      try {
        let st = SidebarController._state;
        st.launcherDragActive = false;
        st.launcherExpanded = true;
        if (!(st.expandedLauncherWidth >= 180)) {
          st.expandedLauncherWidth = 240;
        }
        SidebarController.updateToolbarButton?.();
      } catch (e) {
        console.error("Liz: reabrir barra lateral", e);
      }
    };
    new MutationObserver(() => setTimeout(fix, 0)).observe(sm, { attributes: true, attributeFilter: ["expanded"] });
    setTimeout(fix, 500);
  },
  initFolderKeeper() {
    this.safe("sidebarGuard", () => this.initSidebarGuard());
    this.safe("spaceRouting", () => this.initSpaceRouting());
    this.safe("folderDrop", () => this.initFolderDrop());
    this.safe("zenOrder", () => this.initZenOrder());
    // depois de reiniciar o atributo nao volta sozinho: vem do valor salvo na sessao
    let mark = t => {
      if (this.safe("getCustomTabValue", () => SessionStore.getCustomTabValue(t, "liz-folder-empty")) === "1") {
        t.setAttribute("liz-folder-empty", "true");
        gBrowser.hideTab(t, "liz-folder");
      }
    };
    gBrowser.tabs.forEach(mark);
    for (let g of gBrowser.tabGroups || []) {
      if (g.tabs.length && g.tabs.every(t => this.isFolderKeeper(t))) {
        g.collapsed = true;
      }
    }
    gBrowser.tabContainer.addEventListener("TabGroupCreate", e => setTimeout(() => this.safe("folderMore", () => e.target?.isConnected && this.addFolderMoreButton(e.target)), 0));
    for (let g of gBrowser.tabGroups || []) {
      this.safe("folderMore", () => this.addFolderMoreButton(g));
    }
    gBrowser.tabContainer.addEventListener("SSTabRestoring", e => mark(e.target));
    // "Excluir pasta" e "Desfazer pasta" de verdade acabam com a pasta: nao segura nada nesses casos
    let flag = (obj, fn, groupOf) => {
      let orig = obj?.[fn];
      if (typeof orig !== "function" || orig._liz) {
        return;
      }
      let wrapped = function (...args) {
        let g = groupOf(this, args);
        if (g?.localName === "tab-group") {
          g._lizRemoving = true;
        }
        return orig.apply(this, args);
      };
      wrapped._liz = true;
      obj[fn] = wrapped;
    };
    flag(gBrowser, "removeTabGroup", (_, args) => args[0]);
    flag(gBrowser, "ungroupTabs", (_, args) => args[0]);
    flag(customElements.get("tab-group")?.prototype, "ungroupTabs", self => self);
    // Os eventos TabGrouped/TabUngrouped saem da pasta (target) com a aba em detail. O Firefox apaga a
    // pasta vazia logo depois (MutationObserver), entao a aba escondida entra antes disso.
    gBrowser.tabContainer.addEventListener("TabUngrouped", e => {
      let g = e.target;
      let tab = e.detail;
      if (g?.localName !== "tab-group" || !tab) {
        return;
      }
      if (this.isFolderKeeper(tab)) {
        // a aba escondida saiu da pasta ("Desfazer pasta"): nao tem mais o que segurar
        if (!tab.closing) {
          setTimeout(() => !tab.closing && tab.isConnected && !tab.group && gBrowser.removeTab(tab, { animate: false, skipPermitUnload: true }), 0);
        }
        return;
      }
      if (g._lizRemoving || !g.isConnected || !g.classList.contains("liz-folder") || window.closed || window.closing) {
        return;
      }
      if (!g.tabs.some(t => t !== tab && !t.closing)) {
        this.safe("folderKeeper", () => this.addFolderKeeper(g, tab.getAttribute("liz-space")));
      }
    });
    // uma aba de verdade entrou na pasta: a aba escondida sai
    gBrowser.tabContainer.addEventListener("TabGrouped", e => {
      let g = e.target;
      let t = e.detail;
      if (g?.localName !== "tab-group" || !t || this.isFolderKeeper(t)) {
        return;
      }
      let ghosts = g.tabs.filter(x => this.isFolderKeeper(x) && !x.closing);
      if (ghosts.length) {
        setTimeout(() => ghosts.forEach(x => !x.closing && x.isConnected && gBrowser.removeTab(x, { animate: false, skipPermitUnload: true })), 0);
      }
    });
    setTimeout(() => {
      for (let t of gBrowser.tabs.filter(t => this.isFolderKeeper(t) && !t.group && !t.closing)) {
        gBrowser.removeTab(t, { animate: false, skipPermitUnload: true });
      }
    }, 3000);
    // a aba escondida nunca fica selecionada
    gBrowser.tabContainer.addEventListener("TabSelect", () => {
      let sel = gBrowser.selectedTab;
      if (!this.isFolderKeeper(sel)) {
        return;
      }
      let space = sel.getAttribute("liz-space") || this.activeSpaceId;
      let rest = gBrowser.tabs
        .filter(t => !t.pinned && !t.closing && !t.hidden && !this.isFolderKeeper(t) && !t.group?.collapsed && this.spaceOf(t) === space)
        .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
      if (rest[0]) {
        gBrowser.selectedTab = rest[0];
      } else {
        let nt = gBrowser.addTrustedTab("about:blank", { inBackground: false });
        nt.setAttribute("liz-empty", "true");
        this.setSpace(nt, space);
      }
    });
  },
  initZenFeatures() {
    this.safe("folderPreview", () => this.initFolderPreview());
    this.safe("noEssentialFallback", () => this.initNoEssentialFallback());
    this.safe("newTabButton", () => this.initNewTabButton());
    this.safe("glance", () => this.initGlance());
    this.safe("tabRename", () => this.initTabRename());
    this.safe("pinReset", () => this.initPinReset());
    this.safe("mediaWidget", () => this.initMediaWidget());
    this.safe("spaceWheel", () => this.initSpaceWheel());
  },
  // chamado pelo handleEvent("keydown"); devolve true se tratou a tecla
  zenShortcut(e) {
    if (!Services.prefs.getBoolPref("liz.shortcuts.zen", true) || e.metaKey) {
      return false;
    }
    let k = e.code;
    let run = fn => {
      e.preventDefault();
      e.stopPropagation();
      fn();
      return true;
    };
    if (e.key === "Escape" && this._glance && gBrowser.selectedTab === this._glance.tab) {
      return run(() => this.closeGlance());
    }
    if (e.ctrlKey && e.shiftKey && !e.altKey && k === "KeyC") {
      return run(() => this.copyUrl(false));
    }
    if (e.ctrlKey && e.shiftKey && e.altKey && k === "KeyC") {
      return run(() => this.copyUrl(true));
    }
    if (e.ctrlKey && e.altKey && !e.shiftKey) {
      if (k === "KeyC") {
        return run(() => this.toggleCompact());
      }
      if (k === "KeyQ" || k === "KeyE") {
        return run(() => this.stepSpace(k === "KeyE" ? 1 : -1));
      }
    }
    return false;
  },
  copyUrl(markdown) {
    let b = gBrowser.selectedBrowser;
    let url = b.currentURI?.spec || "";
    if (!url || url === "about:blank") {
      return;
    }
    let text = markdown ? `[${(gBrowser.selectedTab.label || url).replace(/([\[\]])/g, "\\$1")}](${url})` : url;
    Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(text);
    this.toast(markdown ? "Endereço copiado como Markdown" : "Endereço copiado");
  },

  // Ctrl + rolar a roda do mouse em cima da barra lateral troca de espaco
  initSpaceWheel() {
    let side = document.getElementById("sidebar-container") || document.getElementById("sidebar-main");
    let last = 0;
    side?.addEventListener("wheel", e => {
      if (!e.ctrlKey || e.altKey || e.shiftKey || !e.deltaY) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      let now = Date.now();
      if (now - last < 250) {
        return;
      }
      last = now;
      this.stepSpace(e.deltaY > 0 ? 1 : -1);
    }, { passive: false, capture: true });
  },

  // ---- Espiada (Glance): Alt+clique num link abre a pagina num cartao por cima da atual
  initGlance() {
    let { ClickHandlerParent } = ChromeUtils.importESModule("resource:///actors/ClickHandlerParent.sys.mjs");
    let listener = {
      onContentClick: (browser, data) => {
        if (browser?.ownerDocument !== document || !data?.href || data.button !== 0 || !data.altKey || data.ctrlKey || data.shiftKey || data.metaKey) {
          return;
        }
        if (Services.prefs.getBoolPref("liz.glance.enabled", true)) {
          this.openGlance(data.href, data).catch(e => console.error("Liz: espiada", e));
        }
      },
    };
    ClickHandlerParent.addContentClickListener(listener);
    window.addEventListener("unload", () => ClickHandlerParent.removeContentClickListener(listener), { once: true });
    gBrowser.tabContainer.addEventListener("TabSelect", () => {
      let g = this._glance;
      if (g && gBrowser.selectedTab !== g.tab) {
        this.closeGlance({ keepSelection: true });
      }
    });
    gBrowser.tabContainer.addEventListener("TabClose", e => {
      if (this._glance?.tab === e.target) {
        this.cleanGlance(this._glance);
        this._glance = null;
      }
    });
  },
  async openGlance(url, data = null) {
    if (this._glance) {
      this.closeGlance();
    }
    let parent = gBrowser.selectedTab;
    // fundo: foto da pagina atual (escurecida pelo CSS)
    let bg = "";
    try {
      let bmp = await parent.linkedBrowser.browsingContext?.currentWindowGlobal?.drawSnapshot(null, 1, "white");
      if (bmp) {
        let c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
        c.width = bmp.width;
        c.height = bmp.height;
        c.getContext("2d").drawImage(bmp, 0, 0);
        bg = c.toDataURL("image/jpeg", 0.7);
        bmp.close?.();
      }
    } catch (e) {}
    let opts = { inBackground: true, index: parent._tPos + 1, skipAnimation: true };
    let tab;
    if (data?.triggeringPrincipal) {
      let { E10SUtils } = ChromeUtils.importESModule("resource://gre/modules/E10SUtils.sys.mjs");
      tab = gBrowser.addTab(url, {
        ...opts,
        triggeringPrincipal: data.triggeringPrincipal,
        policyContainer: data.policyContainer ? E10SUtils.deserializePolicyContainer(data.policyContainer) : null,
        referrerInfo: data.referrerInfo ? E10SUtils.deserializeReferrerInfo(data.referrerInfo) : null,
        userContextId: data.originAttributes?.userContextId || 0,
        allowInheritPrincipal: true,
      });
    } else {
      tab = gBrowser.addTrustedTab(url, opts);
    }
    tab.setAttribute("liz-glance", "true");
    this.setSpace(tab, parent.pinned ? this.activeSpaceId : this.spaceOf(parent));
    let panel = document.getElementById(tab.linkedPanel);
    let btn = (label, title, fn) => this.el("html:button", { class: "liz-glance-btn", title, onclick: fn }, label);
    let ctl = this.el("html:div", { id: "liz-glance-ctl" },
      btn("✕", "Fechar (Esc)", () => this.closeGlance()),
      btn("⤢", "Abrir como aba", () => this.closeGlance({ expand: true })),
      btn("◫", "Dividir tela com a aba atual", () => this.closeGlance({ split: true })));
    let g = (this._glance = { tab, parent, panel, ctl });
    if (panel) {
      panel.setAttribute("liz-glance", "true");
      if (bg) {
        panel.style.setProperty("--liz-glance-bg", `url("${bg}")`);
      }
      panel.append(ctl);
      g.onClick = e => {
        if (e.target === panel) {
          this.closeGlance();
        }
      };
      panel.addEventListener("click", g.onClick);
    }
    gBrowser.selectedTab = tab;
  },
  cleanGlance(g) {
    if (!g) {
      return;
    }
    g.ctl?.remove();
    if (g.panel) {
      g.panel.removeAttribute("liz-glance");
      g.panel.style.removeProperty("--liz-glance-bg");
      g.onClick && g.panel.removeEventListener("click", g.onClick);
    }
    g.tab.removeAttribute("liz-glance");
  },
  closeGlance({ expand = false, split = false, keepSelection = false } = {}) {
    let g = this._glance;
    if (!g) {
      return;
    }
    this._glance = null;
    this.cleanGlance(g);
    if (expand || g.tab.closing) {
      return;
    }
    if (split && g.parent && !g.parent.closing) {
      gBrowser.selectedTab = g.parent;
      this.safe("glanceSplit", () => gBrowser.addTabSplitView([g.parent, g.tab]));
      return;
    }
    if (!keepSelection && gBrowser.selectedTab === g.tab && g.parent && !g.parent.closing) {
      gBrowser.selectedTab = g.parent;
    }
    gBrowser.removeTab(g.tab, { animate: false, skipPermitUnload: false });
  },

  // ---- Renomear aba: clique duplo no nome (vazio volta ao titulo do site)
  initTabRename() {
    let orig = gBrowser.setTabTitle;
    let self = this;
    gBrowser.setTabTitle = function (tab) {
      let r = orig.call(this, tab);
      let name = self.customTitle(tab);
      if (name) {
        this.setTabLabelForAuthPrompts(tab, name);
        return true;
      }
      return r;
    };
    let reapply = tab => {
      let name = this.customTitle(tab);
      if (name && tab.label !== name) {
        gBrowser.setTabLabelForAuthPrompts(tab, name);
      }
    };
    gBrowser.tabContainer.addEventListener("SSTabRestoring", e => this.safe("tabRenameRestore", () => reapply(e.target)));
    for (let t of gBrowser.tabs) {
      this.safe("tabRenameInit", () => reapply(t));
    }
    gBrowser.tabContainer.addEventListener("dblclick", e => {
      if (!Services.prefs.getBoolPref("liz.tabs.rename", true) || e.button !== 0) {
        return;
      }
      let tab = e.target.closest?.("tab.tabbrowser-tab");
      if (!tab || !e.target.closest(".tab-label-container, .tab-label") || tab.pinned) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      this.startTabRename(tab);
    }, true);
  },
  customTitle(tab) {
    if (tab._lizTitle === undefined) {
      tab._lizTitle = this.safe("getTitle", () => SessionStore.getCustomTabValue(tab, "liz-title")) || "";
    }
    return tab._lizTitle;
  },
  setCustomTitle(tab, name) {
    tab._lizTitle = name || "";
    this.safe("setTitle", () => (name ? SessionStore.setCustomTabValue(tab, "liz-title", name) : SessionStore.deleteCustomTabValue(tab, "liz-title")));
    tab.toggleAttribute("liz-renamed", !!name);
    gBrowser.setTabTitle(tab);
  },
  startTabRename(tab) {
    let label = tab.querySelector(".tab-label-container") || tab;
    let r = label.getBoundingClientRect();
    let input = this.el("html:input", { id: "liz-tab-rename", spellcheck: "false", placeholder: "Nome da aba (vazio volta ao original)" });
    let original = tab.label;
    input.value = original;
    Object.assign(input.style, { left: r.left + "px", top: r.top + "px", width: Math.max(120, r.width) + "px", height: r.height + "px" });
    let done = false;
    let finish = save => {
      if (done) {
        return;
      }
      done = true;
      let v = input.value.trim();
      input.remove();
      // sem mudanca: nao grava (senao o titulo atual do site ficaria "preso" como nome)
      if (save && v !== original) {
        this.setCustomTitle(tab, v);
      }
    };
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") {
        finish(true);
      } else if (e.key === "Escape") {
        finish(false);
      }
    });
    input.addEventListener("blur", () => finish(true));
    document.documentElement.append(input);
    input.focus();
    input.select();
  },

  // ---- Essenciais: lembra o endereco de quando a aba foi fixada e permite voltar a ele
  initPinReset() {
    gBrowser.tabContainer.addEventListener("TabPinned", e => this.safe("pinUrl", () => SessionStore.setCustomTabValue(e.target, "liz-pin-url", this.tabUrl(e.target))));
    gBrowser.tabContainer.addEventListener("TabUnpinned", e => this.safe("pinUrl", () => SessionStore.deleteCustomTabValue(e.target, "liz-pin-url")));
    let menu = document.getElementById("tabContextMenu");
    if (!menu) {
      return;
    }
    let item = this.el("menuitem", { id: "liz-tab-pin-reset", label: "Voltar ao endereço fixado" });
    item.addEventListener("command", () => this.resetPinnedTab(TabContextMenu.contextTab));
    let ren = this.el("menuitem", { id: "liz-tab-rename-item", label: "Renomear aba…" });
    ren.addEventListener("command", () => this.startTabRename(TabContextMenu.contextTab));
    let sep = document.getElementById("liz-tab-sep");
    if (sep) {
      sep.before(item, ren);
    } else {
      menu.prepend(item, ren);
    }
    menu.addEventListener("popupshowing", e => {
      if (e.target !== menu) {
        return;
      }
      let tab = TabContextMenu.contextTab;
      let pinUrl = tab?.pinned ? this.pinnedUrl(tab) : "";
      item.hidden = !pinUrl || pinUrl === this.tabUrl(tab);
      ren.hidden = !tab || tab.pinned || !Services.prefs.getBoolPref("liz.tabs.rename", true);
    });
  },
  pinnedUrl(tab) {
    let u = this.safe("getPinUrl", () => SessionStore.getCustomTabValue(tab, "liz-pin-url")) || "";
    if (!u && tab.pinned) {
      // aba fixada antes da 1.3: o endereco atual vira o "fixado"
      u = this.tabUrl(tab);
      if (u && u !== "about:blank") {
        this.safe("setPinUrl", () => SessionStore.setCustomTabValue(tab, "liz-pin-url", u));
      }
    }
    return u;
  },
  resetPinnedTab(tab) {
    let u = tab && this.pinnedUrl(tab);
    if (!u) {
      return;
    }
    if (tab.linkedPanel) {
      tab.linkedBrowser.fixupAndLoadURIString(u, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
    } else {
      gBrowser.selectedTab = tab;
      tab.linkedBrowser.fixupAndLoadURIString(u, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
    }
  },

  // ---- Midia: um cartao no pe da barra lateral com a aba que esta tocando (tocar/pausar, mudo, ir para a aba)
  initMediaWidget() {
    if (!Services.prefs.getBoolPref("liz.media.widget", true)) {
      return;
    }
    gBrowser.tabContainer.addEventListener("TabAttrModified", e => {
      // titulo e icone mudam o tempo todo enquanto as paginas carregam: so importam na aba que esta tocando
      let changed = e.detail?.changed || [];
      if (changed.some(a => a === "soundplaying" || a === "muted") ||
          (e.target === this._mediaTab && changed.some(a => a === "label" || a === "image"))) {
        if (e.target.soundPlaying) {
          this._mediaTab = e.target;
        }
        this.renderMediaWidget();
      }
    });
    gBrowser.tabContainer.addEventListener("TabClose", e => {
      if (e.target === this._mediaTab) {
        this._mediaTab = null;
        this.renderMediaWidget();
      }
    });
    gBrowser.tabContainer.addEventListener("TabSelect", () => this.renderMediaWidget());
  },
  mediaController(tab) {
    try {
      return tab?.linkedBrowser?.browsingContext?.mediaController || null;
    } catch (e) {
      return null;
    }
  },
  renderMediaWidget() {
    let tab = this._mediaTab;
    let mc = this.mediaController(tab);
    if (mc && this._mcBound !== mc) {
      this._mcBound = mc;
      for (let ev of ["playbackstatechange", "deactivated", "metadatachange"]) {
        mc.addEventListener(ev, () => this.renderMediaWidget());
      }
    }
    let footer = document.getElementById("liz-space-footer");
    let w = document.getElementById("liz-media");
    let show = tab && !tab.closing && mc?.isActive && tab !== gBrowser.selectedTab;
    if (!show) {
      w?.remove();
      return;
    }
    if (!footer) {
      return;
    }
    if (!w) {
      w = this.el("html:div", { id: "liz-media" });
      footer.before(w);
    }
    let meta = this.safe("mediaMeta", () => mc.getMetadata()) || {};
    let playing = mc.isPlaying;
    let btn = (label, title, fn) => this.el("html:button", { class: "liz-media-btn", title, onclick: e => { e.stopPropagation(); fn(); } }, label);
    w.replaceChildren(
      this.el("html:img", { class: "liz-media-ico", src: tab.getAttribute("image") || this.palIcon("globe") }),
      this.el("html:div", { class: "liz-media-text" },
        this.el("html:span", { class: "liz-media-title", text: meta.title || tab.label }),
        this.el("html:span", { class: "liz-media-sub", text: meta.artist || this.hostOf(this.tabUrl(tab)) })),
      btn(playing ? "❚❚" : "▶", playing ? "Pausar" : "Tocar", () => (playing ? mc.pause() : mc.play())),
      btn(tab.muted ? "🔇" : "🔊", tab.muted ? "Ativar som" : "Silenciar", () => tab.toggleMuteAudio()));
    w.onclick = () => (gBrowser.selectedTab = tab);
    w.title = "Ir para a aba";
  },

  // ------------------------------------------------------------------ paleta de comandos
  ACTIONS: [
    ["Modo compacto (mostrar/ocultar barra lateral)", w => w.LizBrowser.toggleCompact()],
    ["Dividir tela", w => w.LizBrowser.splitWithNext()],
    ["Copiar endereço (Ctrl+Shift+C)", w => w.LizBrowser.copyUrl(false)],
    ["Copiar endereço como Markdown", w => w.LizBrowser.copyUrl(true)],
    ["Renomear esta aba", w => w.LizBrowser.startTabRename(w.gBrowser.selectedTab)],
    ["Voltar a aba fixada ao endereço original", w => w.LizBrowser.resetPinnedTab(w.gBrowser.selectedTab)],
    ["Histórico", w => w.PlacesCommandHook.showPlacesOrganizer("History")],
    ["Favoritos", w => w.PlacesCommandHook.showPlacesOrganizer("AllBookmarks")],
    ["Configurações", w => w.openPreferences()],
    ["Conta e sincronização", w => w.openPreferences("paneSync")],
    ["Reabrir aba fechada", "History:UndoCloseTab"],
    ["Tela cheia", "View:FullScreen"],
    ["Próximo espaço", w => w.LizBrowser.stepSpace(1)],
    ["Espaço anterior", w => w.LizBrowser.stepSpace(-1)],
    ["Novo espaço", w => w.LizBrowser.addSpace()],
    ["Nova pasta", w => w.LizBrowser.newFolder()],
    ["Nova janela", "cmd_newNavigator"],
    ["Nova janela privada", "Tools:PrivateBrowsing"],
    ["Downloads", "Tools:Downloads"],
    ["Extensões e temas", "Tools:Addons"],
    ["Senhas", w => w.LoginHelper.openPasswordManager(w, { entryPoint: "mainmenu" })],
    ["Imprimir", "cmd_print"],
    ["Salvar página como", "Browser:SavePage"],
    ["Traduzir página", "cmd_translate"],
    ["Ver código-fonte", "View:PageSource"],
    ["Pôr esta aba em repouso", w => w.LizBrowser.unloadTab(w.gBrowser.selectedTab)],
    ["Procurar atualizações", w => w.LizBrowser.checkUpdate(true)],
    ["Novidades do Liz", w => w.LizBrowser.ensureUpdates({ open: true })],
    ["Sair do Liz", "cmd_quitApplication"],
  ],
  stepSpace(d) {
    let list = this.spaces;
    let i = list.findIndex(s => s.id === this.activeSpaceId);
    this.switchSpace(list[(i + d + list.length) % list.length].id);
  },
  runAction(a) {
    if (typeof a === "string") {
      document.getElementById(a)?.doCommand();
    } else {
      a(window);
    }
  },
  looksLikeUrl(q) {
    return /^[a-z][a-z0-9+.-]*:\S*$/i.test(q) && !/^[a-z]+:\s/i.test(q) && (/^(https?|about|chrome|file|view-source|data|moz-extension):/i.test(q))
      || /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/\S*)?$/i.test(q)
      || /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(q);
  },
  fixUrl(q) {
    try {
      return Services.uriFixup.getFixupURIInfo(q, Ci.nsIURIFixup.FIXUP_FLAG_FIX_SCHEME_TYPOS).preferredURI.spec;
    } catch (e) {
      return "https://" + q;
    }
  },
  openPalette(mode = "new") {
    this.closePalette();
    let input = this.el("html:input", { id: "liz-pal-input", spellcheck: "false", autocomplete: "off", placeholder: "Pesquisar ou digitar endereço…" });
    let list = this.el("html:div", { id: "liz-pal-results" });
    let wrap = this.el("html:div", { id: "liz-palette-wrap" },
      this.el("html:div", { id: "liz-palette" }, this.el("html:div", { id: "liz-pal-head" }, this.el("html:span", { id: "liz-pal-glass" }), input), list));
    wrap.addEventListener("mousedown", e => {
      if (e.target === wrap) {
        this.closePalette();
      }
    });
    let pal = (this._pal = { wrap, input, list, mode, sel: 0, results: [], seq: 0 });
    input.addEventListener("input", () => {
      pal.sel = 0;
      this.renderPalette();
    });
    input.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.closePalette();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        pal.sel = Math.max(0, Math.min(pal.results.length - 1, pal.sel + (e.key === "ArrowDown" ? 1 : -1)));
        this.paintPalette();
      } else if (e.key === "Enter") {
        e.preventDefault();
        this.runResult(pal.results[pal.sel], e.altKey || e.shiftKey);
      }
    });
    input.addEventListener("blur", () => setTimeout(() => {
      if (this._pal === pal && !wrap.contains(document.activeElement)) {
        this.closePalette();
      }
    }, 150));
    document.documentElement.append(wrap);
    let cur = gBrowser.selectedBrowser.currentURI?.spec || "";
    input.value = mode === "edit" && !/^about:(blank|newtab|home)$/.test(cur) ? cur : "";
    input.focus();
    input.select();
    this.renderPalette();
  },
  closePalette() {
    if (this._pal) {
      this._pal.wrap.remove();
      this._pal = null;
    }
  },
  runResult(r, alt) {
    if (!r) {
      return;
    }
    let pal = this._pal;
    this.closePalette();
    if (r.tab) {
      gBrowser.selectedTab = r.tab;
    } else if (r.action) {
      this.runAction(r.action);
    } else if (r.url) {
      let where = pal?.mode === "new" || alt ? "tab" : "current";
      if (where === "tab") {
        this._looseTabAt = performance.now();
      }
      let ctx = where === "tab" ? this.activeSpace?.container || 0 : 0;
      openTrustedLinkIn(r.url, where, ctx ? { userContextId: ctx } : {});
    }
    if (r.url || r.tab) {
      gBrowser.selectedBrowser.focus();
    }
  },
  async renderPalette() {
    let pal = this._pal;
    if (!pal) {
      return;
    }
    let seq = ++pal.seq;
    let q = pal.input.value.trim();
    let ql = q.toLowerCase();
    let match = s => (s || "").toLowerCase().includes(ql);
    let res = [];
    let seen = new Set();
    if (q) {
      if (this.looksLikeUrl(q)) {
        res.push({ icon: "globe", t: q, kind: pal.mode === "new" ? "Abrir" : "Ir", url: this.fixUrl(q) });
      }
      try {
        // Firefox 161: Services.search saiu; o servico de pesquisa agora e um modulo
        let { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
        let engine = await SearchService.getDefault();
        res.push({ icon: "search", t: q, u: "pesquisar no " + engine.name, kind: "Pesquisar", url: engine.getSubmission(q).uri.spec });
      } catch (e) {}
    }
    let tabs = gBrowser.tabs
      .filter(t => t !== gBrowser.selectedTab && !t.closing && (q ? match(t.label) || match(this.tabUrl(t)) : !t.hidden))
      .sort((a, b) => b.lastAccessed - a.lastAccessed)
      .slice(0, q ? 5 : 6);
    for (let t of tabs) {
      let url = this.tabUrl(t);
      seen.add(url);
      res.push({ img: t.getAttribute("image") || "", t: t.label, u: this.hostOf(url).replace(/^www\./, ""), kind: "Ir para a aba", tab: t });
    }
    if (q) {
      try {
        let bms = await PlacesUtils.bookmarks.search(q);
        for (let b of bms.filter(b => b.url).slice(0, 5)) {
          let url = b.url.href;
          if (seen.has(url)) {
            continue;
          }
          seen.add(url);
          res.push({ img: "page-icon:" + url, t: b.title || url, u: this.hostOf(url), kind: "Favorito", url });
        }
      } catch (e) {}
      if (q.length > 1) {
        for (let [label, action] of this.ACTIONS.filter(a => match(a[0])).slice(0, 4)) {
          res.push({ icon: "bolt", t: label, kind: "Ação", action });
        }
      }
    }
    try {
      let db = await PlacesUtils.promiseDBConnection();
      let like = "%" + q.replace(/[/%_]/g, "/$&") + "%";
      let rows = await db.executeCached(
        q
          ? "SELECT url, title FROM moz_places WHERE hidden = 0 AND last_visit_date NOT NULL AND (url LIKE :q ESCAPE '/' OR title LIKE :q ESCAPE '/') ORDER BY frecency DESC LIMIT 20"
          : "SELECT url, title FROM moz_places WHERE hidden = 0 AND last_visit_date NOT NULL ORDER BY last_visit_date DESC LIMIT 20",
        q ? { q: like } : {}
      );
      let n = 0;
      for (let row of rows) {
        let url = row.getResultByName("url");
        if (n >= (q ? 8 : 6) || seen.has(url)) {
          continue;
        }
        seen.add(url);
        n++;
        res.push({ img: "page-icon:" + url, t: row.getResultByName("title") || url, u: this.hostOf(url), kind: "Histórico", url });
      }
    } catch (e) {
      console.error("Liz: historico na paleta", e);
    }
    if (seq !== pal.seq || this._pal !== pal) {
      return;
    }
    pal.results = res;
    pal.sel = Math.min(pal.sel, Math.max(0, res.length - 1));
    pal.list.replaceChildren(
      ...res.map((r, i) => {
        let row = this.el("html:div", { class: "liz-pal-res" },
          this.el("html:img", { class: "liz-pal-ico", src: r.img || this.palIcon(r.icon) }),
          this.el("html:span", { class: "liz-pal-t", text: r.t }),
          r.u ? this.el("html:span", { class: "liz-pal-u", text: r.u }) : null,
          this.el("html:span", { class: "liz-pal-kind", text: r.kind }, r.tab ? this.el("html:span", { class: "liz-pal-arrow", text: "→" }) : null));
        row.toggleAttribute("tabrow", !!r.tab);
        row.querySelector("img").addEventListener("error", e => (e.target.src = this.palIcon("globe")), { once: true });
        row.addEventListener("mousemove", () => {
          if (pal.sel !== i) {
            pal.sel = i;
            this.paintPalette();
          }
        });
        row.addEventListener("mousedown", e => e.preventDefault());
        row.addEventListener("click", e => this.runResult(r, e.ctrlKey || e.shiftKey));
        return row;
      })
    );
    this.paintPalette();
  },
  paintPalette() {
    let rows = this._pal?.list.children || [];
    [...rows].forEach((el, i) => el.toggleAttribute("selected", i === this._pal.sel));
    rows[this._pal?.sel]?.scrollIntoView({ block: "nearest" });
  },
  hostOf(url) {
    try {
      return new URL(url).host || url;
    } catch (e) {
      return url;
    }
  },
  palIcon(name) {
    let px = {
      globe: ["............", "....oooo....", "..oo.oo.oo..", ".o..o..o..o.", ".oooooooooo.", "o...o..o...o", "o...o..o...o", ".oooooooooo.", ".o..o..o..o.", "..oo.oo.oo..", "....oooo....", "............"],
      search: ["............", "..oooo......", ".o....o.....", "o......o....", "o......o....", "o......o....", ".o....o.....", "..oooooo....", ".......oo...", "........oo..", ".........oo.", "............"],
      bolt: ["............", "......oo....", ".....oo.....", "....oo......", "...oo.......", "..oooooo....", "......oo....", ".....oo.....", "....oo......", "...oo.......", "..o.........", "............"],
    }[name] || this.PX.dots;
    return this.pixelSvg(px, { o: "#c4b5fd" }, 12);
  },

  // ------------------------------------------------------------------ espelhar entre PCs (Sync)
  // Veja LizSync.sys.mjs. So a primeira janela normal participa; janelas privadas nunca.
  tabUrl(t) {
    let u = t.linkedBrowser?.currentURI?.spec || "";
    if (!u || u === "about:blank") {
      try {
        let st = JSON.parse(SessionStore.getTabState(t));
        let e = st.entries?.[(st.index || st.entries.length) - 1];
        u = e?.url || st.userTypedValue || u;
      } catch (e) {}
    }
    return u;
  },
  setSid(t, sid) {
    t.setAttribute("liz-sid", sid);
    this.safe("setSid", () => SessionStore.setCustomTabValue(t, "liz-sid", sid));
  },
  syncId(t) {
    let sid = t.getAttribute("liz-sid") || this.safe("getSid", () => SessionStore.getCustomTabValue(t, "liz-sid")) || "";
    if (!sid) {
      // abas fixadas: id pelo site, para os Essenciais iguais nos dois PCs virarem um so
      let host = t.pinned ? this.hostOf(this.tabUrl(t)).replace(/^www\./, "").replace(/[^a-z0-9.-]/gi, "").slice(0, 48) : "";
      sid = host ? "pin-" + host : Services.uuid.generateUUID().toString().slice(1, -1);
      this.setSid(t, sid);
    } else {
      t.setAttribute("liz-sid", sid);
    }
    return sid;
  },
  syncableUrl(url) {
    return /^(https?|ftp|file):/i.test(url);
  },
  syncCollect() {
    let items = {};
    this.spaces.forEach((s, i) => {
      if (s.id !== "novidades") {
        items["s-" + s.id] = { k: "space", name: s.name, color: s.color, order: i };
      }
    });
    let used = new Set();
    gBrowser.tabs.forEach((t, i) => {
      if (t.closing || t.getAttribute("liz-notes") || t.hasAttribute("liz-glance") || t.hasAttribute("liz-empty") || this.isFolderKeeper(t)) {
        return;
      }
      let g = t.group;
      if (g && g.label === this.UPDATES_FOLDER) {
        return;
      }
      let space = t.pinned ? null : this.spaceOf(t);
      if (space === "novidades") {
        return;
      }
      let url = this.tabUrl(t);
      if (!this.syncableUrl(url)) {
        return;
      }
      let sid = this.syncId(t);
      if (used.has(sid)) {
        // aba duplicada (copia o id da original): ganha um id novo
        sid = Services.uuid.generateUUID().toString().slice(1, -1);
        this.setSid(t, sid);
      }
      used.add(sid);
      let gid = g ? g.id : null;
      items["t-" + sid] = { k: "tab", url, title: t.label, pinned: !!t.pinned, space, group: gid, order: i };
      if (gid && !items["g-" + gid]) {
        items["g-" + gid] = { k: "group", label: g.label, color: g.color, space };
      }
    });
    return items;
  },
  syncPutInGroup(tab, gid, info) {
    let g = gBrowser.getTabGroupById(gid);
    if (g) {
      if (tab.group !== g) {
        gBrowser.moveTabToExistingGroup(tab, g);
      }
    } else {
      g = gBrowser.addTabGroup([tab], { id: gid, label: info?.label || "Pasta", color: info?.color || "purple" });
    }
    g?.classList.add("liz-folder");
  },
  syncCreateTab(sid, it, groupInfo, index) {
    let t = gBrowser.addTrustedTab(it.url, {
      createLazyBrowser: true,
      lazyTabTitle: it.title || it.url,
      inBackground: true,
      skipAnimation: true,
      index,
    });
    this.setSid(t, sid);
    if (it.pinned) {
      gBrowser.pinTab(t);
    } else {
      this.setSpace(t, it.space && this.spaces.some(s => s.id === it.space) ? it.space : this.activeSpaceId);
      if (it.group) {
        this.syncPutInGroup(t, it.group, groupInfo.get(it.group));
      }
    }
    return t;
  },
  async applySync(list) {
    let spaceRecs = list.filter(r => r.id.startsWith("s-"));
    let groupRecs = list.filter(r => r.id.startsWith("g-"));
    let tabRecs = list.filter(r => r.id.startsWith("t-"));
    // espacos
    let spaces = this.spaces;
    let order = new Map(spaces.map((s, i) => [s.id, i]));
    let changed = false;
    for (let r of spaceRecs) {
      let id = r.id.slice(2);
      if (id === "novidades") {
        continue;
      }
      let i = spaces.findIndex(s => s.id === id);
      if (r.deleted) {
        if (i >= 0 && this.regularSpaceCount(spaces) > 1) {
          spaces.splice(i, 1);
          changed = true;
        }
      } else if (r.item) {
        if (i < 0) {
          spaces.push({ id, name: r.item.name, color: r.item.color });
        } else {
          Object.assign(spaces[i], { name: r.item.name, color: r.item.color });
        }
        order.set(id, r.item.order ?? order.get(id) ?? 99);
        changed = true;
      }
    }
    if (changed) {
      spaces.sort((a, b) => (a.id === "novidades") - (b.id === "novidades") || (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
      this.spaces = spaces;
    }
    // abas
    let byId = new Map();
    for (let t of gBrowser.tabs) {
      let sid = t.getAttribute("liz-sid") || this.safe("getSid", () => SessionStore.getCustomTabValue(t, "liz-sid"));
      if (sid) {
        byId.set(sid, t);
      }
    }
    let groupInfo = new Map(groupRecs.filter(r => r.item).map(r => [r.id.slice(2), r.item]));
    let toClose = [];
    for (let r of tabRecs) {
      let sid = r.id.slice(2);
      let tab = byId.get(sid);
      let it = r.item;
      if (r.deleted) {
        if (tab) {
          toClose.push(tab);
        }
        continue;
      }
      if (!it || !this.syncableUrl(it.url || "")) {
        continue;
      }
      try {
        if (!tab) {
          byId.set(sid, this.syncCreateTab(sid, it, groupInfo, it.pinned ? undefined : Math.min(it.order ?? gBrowser.tabs.length, gBrowser.tabs.length)));
          continue;
        }
        if (it.url !== this.tabUrl(tab) && !tab.selected) {
          // o outro PC navegou nesta aba: troca por uma aba nova (leve) com o endereco novo
          let fresh = this.syncCreateTab(sid, it, groupInfo, tab._tPos);
          toClose.push(tab);
          byId.set(sid, fresh);
          continue;
        }
        if (!!it.pinned !== tab.pinned) {
          if (it.pinned) {
            gBrowser.pinTab(tab);
          } else {
            gBrowser.unpinTab(tab);
          }
        }
        if (!it.pinned) {
          if (it.space && it.space !== this.spaceOf(tab) && this.spaces.some(s => s.id === it.space)) {
            this.setSpace(tab, it.space);
          }
          let cur = tab.group?.id || null;
          if (cur !== (it.group || null)) {
            if (it.group) {
              this.syncPutInGroup(tab, it.group, groupInfo.get(it.group));
            } else {
              gBrowser.ungroupTab(tab);
            }
          }
        }
      } catch (e) {
        console.error("Liz: aplicar aba do Sync", e);
      }
    }
    if (toClose.length) {
      if (toClose.length >= gBrowser.tabs.length) {
        gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL, { inBackground: true });
      }
      if (toClose.includes(gBrowser.selectedTab)) {
        let keep = gBrowser.visibleTabs.find(t => !toClose.includes(t) && !t.pinned) || gBrowser.tabs.find(t => !toClose.includes(t));
        if (keep) {
          gBrowser.selectedTab = keep;
        }
      }
      gBrowser.removeTabs(toClose, { animate: false, skipPermitUnload: true, skipSessionStore: false });
    }
    // pastas: nome e cor
    for (let r of groupRecs) {
      let g = gBrowser.getTabGroupById(r.id.slice(2));
      if (!g) {
        continue;
      }
      if (r.deleted) {
        if (g.tabs.length) {
          g.ungroupTabs();
        }
      } else if (r.item) {
        if (r.item.label != null && g.label !== r.item.label) {
          g.label = r.item.label;
        }
        if (r.item.color && g.color !== r.item.color) {
          g.color = r.item.color;
        }
      }
    }
    // reaplica o espaco ativo (esconde o que chegou de outros espacos)
    this.switchSpace(this.activeSpaceId, { focus: false });
  },
  syncLocalChanged() {
    if (!this._lizSync || this._syncTimer) {
      return;
    }
    this._syncTimer = setTimeout(() => {
      this._syncTimer = null;
      this._lizSync?.noteLocalChanges().catch(e => console.error("Liz: sync", e));
    }, 2500);
  },
  initSync() {
    if (PrivateBrowsingUtils.isWindowPrivate(window) || !Services.prefs.getBoolPref("liz.sync.spaces", true)) {
      return;
    }
    let start = () => {
      if (this._lizSync || UIState.get().status !== UIState.STATUS_SIGNED_IN) {
        return;
      }
      try {
        let { LizSync } = ChromeUtils.importESModule("chrome://branding/content/LizSync.sys.mjs");
        this._lizSync = LizSync;
        LizSync.attach(window);
      } catch (e) {
        console.error("Liz: sync de espacos", e);
      }
    };
    start();
    let obs = () => start();
    Services.obs.addObserver(obs, "sync-ui-state:update");
    window.addEventListener("unload", () => Services.obs.removeObserver(obs, "sync-ui-state:update"), { once: true });
    for (let ev of ["TabOpen", "TabClose", "TabMove", "TabPinned", "TabUnpinned", "TabGrouped", "TabUngrouped", "TabGroupCreate", "TabGroupRemoved", "TabAttrModified"]) {
      gBrowser.tabContainer.addEventListener(ev, () => this.syncLocalChanged());
    }
    gBrowser.addTabsProgressListener({
      onLocationChange: (browser, webProgress) => {
        if (webProgress?.isTopLevel) {
          this.syncLocalChanged();
        }
      },
    });
    Services.prefs.addObserver("liz.spaces", this._syncPrefObs = () => this.syncLocalChanged());
    window.addEventListener("unload", () => Services.prefs.removeObserver("liz.spaces", this._syncPrefObs), { once: true });
    // rede de seguranca: mudancas que nao geram evento (ex.: renomear pasta)
    this._syncPoll = setInterval(() => this.syncLocalChanged(), 20000);
  },

  // ------------------------------------------------------------------ atualizador automatico
  // Duas fontes, a versao mais nova vence:
  //  1. pasta local (Windows): Documentos\liz-gecko\dist (ou liz.update.source), para quem compila em casa;
  //  2. GitHub Releases do repositorio em liz.update.repo ("dono/repositorio").
  // "Reiniciar e atualizar" fecha o Liz, instala sem janela e reabre com as mesmas abas.
  get isWindows() {
    return Services.appinfo.OS === "WINNT";
  },
  updateDir() {
    let src = Services.prefs.getStringPref("liz.update.source", "").trim();
    if (src) {
      return src;
    }
    try {
      return PathUtils.join(Services.dirsvc.get("Docs", Ci.nsIFile).path, "liz-gecko", "dist");
    } catch (e) {
      return null;
    }
  },
  versionNewer(a, b) {
    let pa = String(a).split(".").map(Number);
    let pb = String(b).split(".").map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) {
        return (pa[i] || 0) > (pb[i] || 0);
      }
    }
    return false;
  },
  startUpdater() {
    if (PrivateBrowsingUtils.isWindowPrivate(window)) {
      return;
    }
    // so a primeira janela procura (evita avisos repetidos com varias janelas abertas)
    if (BrowserWindowTracker.getOrderedWindows({ private: false }).length > 1) {
      return;
    }
    setTimeout(() => this.checkUpdate(false), 10000);
    this._updTimer = setInterval(() => this.checkUpdate(false), 30 * 60 * 1000);
    window.addEventListener("unload", () => clearInterval(this._updTimer), { once: true });
  },
  async localUpdateInfo() {
    let dir = this.updateDir();
    if (!dir || !this.isWindows) {
      return null;
    }
    try {
      let ver = (await IOUtils.readUTF8(PathUtils.join(dir, "liz-gecko-versao.txt"))).trim();
      let setup = PathUtils.join(dir, "liz-gecko-setup.exe");
      if (/^\d+(\.\d+)*$/.test(ver) && (await IOUtils.exists(setup))) {
        return { ver, setup };
      }
    } catch (e) {}
    return null;
  },
  async githubUpdateInfo() {
    let repo = Services.prefs.getStringPref("liz.update.repo", "").trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
      return null;
    }
    try {
      let r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
        credentials: "omit",
      });
      if (!r.ok) {
        return null;
      }
      let j = await r.json();
      let ver = String(j.tag_name || "").replace(/^v/i, "");
      if (!/^\d+(\.\d+)*$/.test(ver)) {
        return null;
      }
      let want = this.isWindows ? /setup.*\.exe$/i : /linux.*x86_64.*\.tar\.(xz|bz2|gz)$/i;
      let asset = (j.assets || []).find(x => want.test(x.name));
      return { ver, url: asset?.browser_download_url || null, page: j.html_url, remote: true };
    } catch (e) {
      console.error("Liz: procurar atualizacao no GitHub", e);
      return null;
    }
  },
  async checkUpdate(manual) {
    if (!manual && !Services.prefs.getBoolPref("liz.update.auto", true)) {
      return;
    }
    let best = null;
    for (let info of [await this.localUpdateInfo(), await this.githubUpdateInfo()]) {
      if (info && this.versionNewer(info.ver, this.VERSION) && (!best || this.versionNewer(info.ver, best.ver))) {
        best = info;
      }
    }
    if (best) {
      this.showUpdateBar(best);
    } else if (manual) {
      this.toast(`Você já está na versão mais recente (${this.VERSION})`);
    }
  },
  // avisos no canto inferior direito (cartao flutuante), em vez da barra em cima da pagina
  cornerCard({ id, title, text, buttons = [], timeout = 0, logo = false }) {
    let stack = document.getElementById("liz-corner");
    if (!stack) {
      stack = this.el("html:div", { id: "liz-corner" });
      (document.body || document.documentElement).append(stack);
    }
    if (id) {
      stack.querySelector(`[cardid="${id}"]`)?.remove();
    }
    let card = this.el("html:div", { class: "liz-card", cardid: id || undefined });
    let close = () => {
      card.setAttribute("closing", "true");
      setTimeout(() => card.remove(), 200);
    };
    card.append(
      ...(logo ? [this.el("html:img", { class: "logo", src: this.logoUrl(Services.prefs.getStringPref("liz.ui.logo", "cube")) })] : []),
      this.el("html:div", { class: "body" },
        title ? this.el("html:b", { text: title }) : null,
        text ? this.el("html:span", { text }) : null,
        buttons.length ? this.el("html:div", { class: "btns" }, ...buttons.map(([label, fn, primary]) =>
          this.el("html:button", { class: primary ? "primary" : "", text: label, onclick: () => { if (fn() !== false) close(); } }))) : null),
      this.el("html:button", { class: "x", title: "Fechar", text: "×", onclick: close }));
    stack.append(card);
    if (timeout) {
      setTimeout(close, timeout);
    }
    return card;
  },
  toast(text) {
    this.cornerCard({ text, timeout: 5000 });
  },
  async showUpdateBar(info) {
    if (document.querySelector('#liz-corner [cardid="liz-update"]')) {
      return;
    }
    let buttons = [];
    if (info.setup || info.url) {
      buttons.push(["Reiniciar e atualizar", () => this.applyUpdate(info), true]);
    }
    if (info.page) {
      buttons.push(["Ver novidades", () => openTrustedLinkIn(info.page, "tab")]);
    }
    this.cornerCard({ id: "liz-update", logo: true, title: `Liz Browser ${info.ver} disponível`, text: "Uma nova versão do Liz está pronta para instalar.", buttons });
  },
  async downloadTo(url, file) {
    let r = await fetch(url, { credentials: "omit" });
    if (!r.ok) {
      throw new Error("download falhou: " + r.status);
    }
    await IOUtils.write(file, new Uint8Array(await r.arrayBuffer()));
  },
  async applyUpdate(info) {
    if (this._updating) {
      return;
    }
    this._updating = true;
    try {
      let tmp = PathUtils.join(PathUtils.tempDir, "liz-gecko-update");
      await IOUtils.makeDirectory(tmp, { ignoreExisting: true });
      if (info.url) {
        this.toast("Baixando a atualização do Liz…");
      }
      if (this.isWindows) {
        await this.applyUpdateWindows(info, tmp);
      } else {
        await this.applyUpdateLinux(info, tmp);
      }
      // reabre com as mesmas abas
      Services.prefs.setBoolPref("browser.sessionstore.resume_session_once", true);
      Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
    } catch (e) {
      console.error("Liz: atualizacao", e);
      this._updating = false;
      this.toast("Não foi possível iniciar a atualização");
    }
  },
  async applyUpdateWindows(info, tmp) {
    let setup = PathUtils.join(tmp, "liz-gecko-setup.exe");
    if (info.url) {
      await this.downloadTo(info.url, setup);
    } else {
      await IOUtils.copy(info.setup, setup);
    }
    let exe = Services.dirsvc.get("XREExeF", Ci.nsIFile);
    let installDir = exe.parent.path;
    let ini = PathUtils.join(tmp, "install.ini");
    // sem atalhos novos (os que existem continuam), sem servico de manutencao
    await IOUtils.writeUTF8(ini, ["[Install]", `InstallDirectoryPath=${installDir}`, "TaskbarShortcut=false", "DesktopShortcut=false",
      "StartMenuShortcuts=false", "MaintenanceService=false", "PrivateBrowsingShortcut=false", "OptionalExtensions=false", ""].join("\r\n"));
    let q = s => "'" + s.replace(/'/g, "''") + "'";
    let ps1 = PathUtils.join(tmp, "atualizar.ps1");
    // com BOM: o PowerShell 5 le o arquivo como UTF-8 (caminhos com acento)
    await IOUtils.writeUTF8(ps1, "﻿" + [
      "Start-Transcript -Path " + q(PathUtils.join(tmp, "atualizar.log")) + " -Force | Out-Null",
      "$dir = " + q(installDir),
      "$t = 0",
      "while ((Get-Process liz -ErrorAction SilentlyContinue | Where-Object { $_.Path -like ($dir + '\\*') }) -and $t -lt 180) { Start-Sleep 1; $t++ }",
      // o Liz nao fechou: nao instala por cima dele
      "if (Get-Process liz -ErrorAction SilentlyContinue | Where-Object { $_.Path -like ($dir + '\\*') }) { 'Liz ainda aberto; atualizacao cancelada'; exit 1 }",
      "Start-Sleep 1",
      `$p = Start-Process -FilePath ${q(setup)} -ArgumentList ${q("/INI=" + ini)} -Wait -PassThru`,
      "'instalador terminou: ' + $p.ExitCode",
      // o cache de inicializacao guarda o liz.js/css antigos (o numero do build nao muda entre versoes do Liz)
      `Remove-Item -Recurse -Force -ErrorAction SilentlyContinue ${q(PathUtils.join(Services.dirsvc.get("ProfLD", Ci.nsIFile).path, "startupCache"))}`,
      `Start-Process -FilePath ${q(exe.path)} -ArgumentList '-purgecaches'`,
      "Stop-Transcript | Out-Null",
      "",
    ].join("\r\n"));
    let ps = Services.dirsvc.get("SysD", Ci.nsIFile);
    ps.append("WindowsPowerShell");
    ps.append("v1.0");
    ps.append("powershell.exe");
    let proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
    proc.init(ps);
    proc.startHidden = true;
    proc.runw(false, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", ps1], 7);
  },
  // Linux: o pacote .tar.xz e extraido por cima da pasta onde o Liz esta (precisa poder escrever nela;
  // se foi instalado pelo sistema, abre a pagina da versao para baixar manualmente).
  async applyUpdateLinux(info, tmp) {
    let exe = Services.dirsvc.get("XREExeF", Ci.nsIFile);
    let installDir = exe.parent.path;
    let probe = PathUtils.join(installDir, ".liz-write-test");
    try {
      await IOUtils.writeUTF8(probe, "ok");
      await IOUtils.remove(probe);
    } catch (e) {
      openTrustedLinkIn(info.page || "about:blank", "tab");
      throw new Error("sem permissao de escrita em " + installDir);
    }
    if (!info.url) {
      throw new Error("sem pacote Linux na versao");
    }
    let archive = PathUtils.join(tmp, "liz-gecko-linux.tar" + (info.url.match(/\.tar(\.\w+)$/)?.[1] || ".xz"));
    await this.downloadTo(info.url, archive);
    let q = s => "'" + s.replace(/'/g, "'\\''") + "'";
    let x = PathUtils.join(tmp, "x");
    let sh = PathUtils.join(tmp, "atualizar.sh");
    await IOUtils.writeUTF8(sh, [
      "#!/bin/sh",
      `exec >${q(PathUtils.join(tmp, "atualizar.log"))} 2>&1`,
      `PID=${Services.appinfo.processID}`,
      "i=0",
      'while kill -0 "$PID" 2>/dev/null && [ "$i" -lt 180 ]; do sleep 1; i=$((i+1)); done',
      'if kill -0 "$PID" 2>/dev/null; then echo "Liz ainda aberto; atualizacao cancelada"; exit 1; fi',
      `rm -rf ${q(x)} && mkdir -p ${q(x)}`,
      `tar -xf ${q(archive)} -C ${q(x)} || exit 1`,
      // o pacote traz uma pasta "liz/"; copia o conteudo dela por cima da instalacao
      `src=$(find ${q(x)} -mindepth 1 -maxdepth 1 -type d | head -n 1)`,
      `cp -a "$src"/. ${q(installDir)}/ || exit 1`,
      `rm -rf ${q(x)} ${q(PathUtils.join(Services.dirsvc.get("ProfLD", Ci.nsIFile).path, "startupCache"))}`,
      `nohup ${q(exe.path)} -purgecaches >/dev/null 2>&1 &`,
      "",
    ].join("\n"));
    let shell = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
    shell.initWithPath("/bin/sh");
    let proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
    proc.init(shell);
    // setsid: o script continua vivo depois que o Liz fecha
    proc.runw(false, ["-c", `if command -v setsid >/dev/null; then setsid sh ${q(sh)} </dev/null & else nohup sh ${q(sh)} </dev/null & fi`], 2);
  },
});

// ==================================================================== 1.3.4: introducao (primeira abertura)
// Igual a do Liz original: boas-vindas com o cubo girando como um cubo magico, depois tema,
// cor, posicao das abas e icone. Aparece uma vez numa instalacao nova; depois fica no menu do cubo.
Object.assign(LizBrowser, {
  INTRO_STEPS: 5,

  maybeIntro() {
    if (PrivateBrowsingUtils.isWindowPrivate(window) || Services.prefs.getBoolPref("liz.onboarded", false)) {
      return;
    }
    if (!this._freshProfile) {
      // quem ja usava o Liz antes desta versao nao precisa da introducao
      Services.prefs.setBoolPref("liz.onboarded", true);
      return;
    }
    this.showIntro();
  },

  showIntro() {
    document.getElementById("liz-intro")?.remove();
    this._introStep = 0;
    let box = this.el("html:div", { id: "liz-intro" });
    box.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        this.finishIntro();
      }
    });
    (document.body || document.documentElement).append(box);
    this.renderIntro(true);
  },

  finishIntro() {
    Services.prefs.setBoolPref("liz.onboarded", true);
    let box = document.getElementById("liz-intro");
    if (box) {
      box.setAttribute("closing", "true");
      setTimeout(() => box.remove(), 220);
    }
  },

  // cubo em SVG com 9 quadradinhos; linhas e colunas giram e depois desfazem os giros
  introCube(colors) {
    let ns = "http://www.w3.org/2000/svg";
    let svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("class", "liz-intro-cube");
    let gs = colors.map((c, k) => {
      let g = document.createElementNS(ns, "g");
      let r = document.createElementNS(ns, "rect");
      for (let [a, v] of Object.entries({ x: 2, y: 2, width: 18, height: 18, rx: 4, fill: c })) {
        r.setAttribute(a, v);
      }
      r.style.animationDelay = ((k % 3) + Math.floor(k / 3)) * 80 + "ms";
      g.append(r);
      svg.append(g);
      return g;
    });
    let cell = gs.map((_, k) => k);
    let EASE = "transform .42s cubic-bezier(.55,0,.2,1), opacity .2s";
    let tr = (x, y) => `translate(${x * 21}px, ${y * 21}px)`;
    gs.forEach((g, i) => (g.style.transform = tr(i % 3, Math.floor(i / 3))));
    let move = m => gs.forEach((g, i) => {
      let c = cell[i], x = c % 3, y = Math.floor(c / 3);
      if (m.row ? y !== m.idx : x !== m.idx) {
        return;
      }
      let nx = m.row ? (x + m.dir + 3) % 3 : x, ny = m.row ? y : (y + m.dir + 3) % 3;
      cell[i] = ny * 3 + nx;
      g.style.transition = EASE;
      if (Math.abs(nx - x) <= 1 && Math.abs(ny - y) <= 1) {
        g.style.transform = tr(nx, ny);
        return;
      }
      // como num cubo de verdade: a peca da ponta desliza para fora (cortada pela borda)
      // enquanto uma copia dela entra pelo outro lado, junto com o resto da camada
      let ghost = g.cloneNode(true);
      ghost.firstChild.style.animation = "none";
      ghost.style.transition = "none";
      ghost.style.transform = m.row ? tr(nx - m.dir, ny) : tr(nx, ny - m.dir);
      svg.append(ghost);
      ghost.getBoundingClientRect();
      ghost.style.transition = EASE;
      ghost.style.transform = tr(nx, ny);
      g.style.transform = m.row ? tr(x + m.dir, y) : tr(x, y + m.dir);
      setTimeout(() => {
        g.style.transition = "none";
        g.style.transform = tr(nx, ny);
        g.getBoundingClientRect();
        ghost.remove();
      }, 440);
    });
    // icone pequeno: gira mesmo com os efeitos de animacao do Windows desligados (igual ao site)
    let run = () => {
      if (!svg.isConnected) {
        return;
      }
      let moves = Array.from({ length: 5 }, () => ({ row: Math.random() < 0.5, idx: Math.floor(Math.random() * 3), dir: Math.random() < 0.5 ? 1 : -1 }));
      let seq = [...moves, ...moves.slice().reverse().map(m => ({ ...m, dir: -m.dir }))];
      let i = 0;
      let step = () => {
        if (!svg.isConnected) {
          return;
        }
        if (i < seq.length) {
          move(seq[i++]);
          setTimeout(step, i === moves.length ? 1100 : 600);
        } else {
          setTimeout(run, 2400);
        }
      };
      step();
    };
    setTimeout(run, 1500);
    return svg;
  },

  introLogo() {
    let k = Services.prefs.getStringPref("liz.ui.logo", "cube");
    if (k === "cube" || k === "pride") {
      return this.introCube(k === "pride" ? this.PRIDE : this.CUBE);
    }
    return this.el("html:img", { class: "liz-intro-pixel", src: this.logoUrl(k), draggable: "false" });
  },

  // tema do Liz: claro, escuro ou igual ao Windows/sistema (ui.systemUsesDarkTheme vale para a janela e para os sites)
  introTheme() {
    if (!Services.prefs.prefHasUserValue("ui.systemUsesDarkTheme")) {
      return "auto";
    }
    return Services.prefs.getIntPref("ui.systemUsesDarkTheme") ? "dark" : "light";
  },
  setIntroTheme(mode) {
    if (mode === "auto") {
      Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
    } else {
      Services.prefs.setIntPref("ui.systemUsesDarkTheme", mode === "dark" ? 1 : 0);
    }
  },

  introMock(theme, horiz) {
    return this.el("html:div", { class: "liz-mock", theme, horiz: horiz ? "true" : undefined },
      this.el("html:div", { class: "sb" }, this.el("html:i", { class: "a" }), this.el("html:i"), this.el("html:i"), this.el("html:i")),
      this.el("html:div", { class: "pg" }));
  },

  introChoice(on, onclick, ...kids) {
    return this.el("html:button", { class: "liz-ch", sel: on ? "true" : undefined, onclick: () => { onclick(); this.renderIntro(); } }, ...kids);
  },

  renderIntro(first = false) {
    let box = document.getElementById("liz-intro");
    if (!box) {
      return;
    }
    let n = this.INTRO_STEPS;
    let step = this._introStep;
    let h1 = t => this.el("html:h1", { text: t });
    let sub = t => this.el("html:p", { class: "sub", text: t });
    let darkNow = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    let steps = [
      () => [this.el("html:div", { class: "hero" }, this.introLogo(), h1("Bem-vindo ao Liz Browser"),
        sub("Vamos deixar o navegador do seu jeito. Leva menos de um minuto, e dá para mudar tudo depois no menu do cubo."))],
      () => {
        let cur = this.introTheme();
        return [h1("Claro ou escuro?"), sub("Os sites que têm versão clara e escura seguem a sua escolha."),
          this.el("html:div", { class: "choices" },
            this.introChoice(cur === "dark", () => this.setIntroTheme("dark"), this.introMock("dark"), this.el("html:b", { text: "Escuro" }), this.el("html:span", { text: "Confortável à noite e em ambientes escuros." })),
            this.introChoice(cur === "light", () => this.setIntroTheme("light"), this.introMock("light"), this.el("html:b", { text: "Claro" }), this.el("html:span", { text: "Fundo claro, ótimo de dia." })),
            this.introChoice(cur === "auto", () => this.setIntroTheme("auto"), this.introMock(darkNow), this.el("html:b", { text: "Automático" }), this.el("html:span", { text: "Segue o tema do sistema." })))];
      },
      () => {
        let cur = (this.spaces.find(s => s.id === this.activeSpaceId) || this.spaces[0])?.color?.toLowerCase();
        return [h1("Escolha uma cor"), sub("Ela pinta a janela, a aba ativa e os detalhes. Depois cada espaço pode ter a sua."),
          this.el("html:div", { class: "swatches" }, ...this.SPACE_COLORS.map(c => this.el("html:button", {
            class: "swatch", sel: c.toLowerCase() === cur ? "true" : undefined, style: `background: linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 45%, #120f18))`,
            onclick: () => {
              Services.prefs.setStringPref("liz.ui.color", c);
              for (let s of this.spaces) {
                this.setSpaceColor(s.id, c);
              }
              this.renderIntro();
            },
          })))];
      },
      () => {
        let vert = Services.prefs.getBoolPref("sidebar.verticalTabs", false);
        let th = darkNow;
        return [h1("Onde ficam as abas?"), sub("Na vertical as abas ficam na barra lateral, com pastas e espaços. Na horizontal ficam no topo."),
          this.el("html:div", { class: "choices" },
            this.introChoice(vert, () => Services.prefs.setBoolPref("sidebar.verticalTabs", true), this.introMock(th), this.el("html:b", { text: "Vertical (padrão)" }), this.el("html:span", { text: "Abas, pastas e espaços na barra lateral." })),
            this.introChoice(!vert, () => Services.prefs.setBoolPref("sidebar.verticalTabs", false), this.introMock(th, true), this.el("html:b", { text: "Horizontal" }), this.el("html:span", { text: "Abas no topo, como nos navegadores clássicos." })))];
      },
      () => {
        let cur = Services.prefs.getStringPref("liz.ui.logo", "cube");
        return [h1("Ícone do navegador"), sub("Aparece na barra lateral e, no Windows, na barra de tarefas e na área de trabalho."),
          this.el("html:div", { class: "choices icons" }, ...this.LOGO_CHOICES.map(([k, label]) =>
            this.introChoice(cur === k, () => this.setLogo(k), this.el("html:img", { src: this.logoUrl(k), draggable: "false" }), this.el("html:b", { text: label + (k === "cube" ? " (padrão)" : "") }))))];
      },
    ];
    let go = d => () => {
      this._introStep = Math.max(0, Math.min(n - 1, step + d));
      this.renderIntro(true);
    };
    let last = step === n - 1;
    let card = this.el("html:div", { class: "card" },
      this.el("html:div", { class: "step", anim: first ? "true" : undefined }, ...steps[step]()),
      this.el("html:div", { class: "foot" },
        step === 0 ? this.el("html:button", { class: "btn", text: "Pular", onclick: () => this.finishIntro() })
          : this.el("html:button", { class: "btn", text: "Voltar", onclick: go(-1) }),
        this.el("html:div", { class: "dots" }, ...Array.from({ length: n }, (_, i) => this.el("html:i", { sel: i === step ? "true" : undefined }))),
        this.el("html:button", { class: "btn primary", text: step === 0 ? "Começar" : last ? "Concluir" : "Continuar", onclick: last ? () => this.finishIntro() : go(1) })));
    // o cubo continua girando entre um passo e outro sem recomecar: so troca o cartao
    box.replaceChildren(card);
    card.querySelector(".btn.primary")?.focus();
  },
});

LizBrowser.init().catch(e => console.error("Liz: falha ao iniciar", e));
