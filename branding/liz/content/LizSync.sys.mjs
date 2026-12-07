/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Liz Browser (Gecko): espelha espacos, pastas, abas, abas fixadas e essenciais entre os PCs
 * logados na mesma Conta Firefox, como a sincronizacao de espacos do Zen Browser
 * (zen-browser/desktop, MPL 2.0), que serviu de inspiracao para usar um motor proprio do Sync.
 *
 * Cada espaco, pasta e aba vira um registro criptografado na colecao "lizspaces" do Sync.
 * Cada registro tem um id estavel (aba: valor "liz-sid" guardado na sessao), entao fechar uma aba
 * ou apagar uma pasta num PC apaga o mesmo item no outro. Conflito: vale a mudanca mais recente
 * (regra normal do Sync).
 *
 * O lado da janela (liz.js) fornece collect() (estado atual) e applySync() (aplica o que chegou).
 */

import {
  LegacyTracker,
  Store,
  SyncEngine,
} from "resource://services-sync/engines.sys.mjs";
import { CryptoWrapper } from "resource://services-sync/record.sys.mjs";
import { Utils } from "resource://services-sync/util.sys.mjs";
import { SCORE_INCREMENT_XLARGE } from "resource://services-sync/constants.sys.mjs";

const PULL_INTERVAL_MS = 60 * 1000;

export const LizSync = {
  engine: null,
  _windows: [],
  _snapshot: null, // id -> chave (json sem o titulo) do ultimo estado conhecido
  _cache: null,
  _cacheTime: 0,
  _applying: false,
  _timer: null,
  _registering: null,

  // ---------------------------------------------------------------- janelas
  attach(win) {
    if (!this._windows.includes(win)) {
      this._windows.push(win);
      win.addEventListener("unload", () => {
        this._windows = this._windows.filter(w => w !== win);
      }, { once: true });
    }
    this.ensureRegistered();
  },
  get win() {
    return this._windows.find(w => !w.closed && w.LizBrowser?._ready) || null;
  },

  // ---------------------------------------------------------------- estado local
  collect() {
    let now = Date.now();
    if (this._cache && now - this._cacheTime < 500) {
      return this._cache;
    }
    let win = this.win;
    let items = win ? win.LizBrowser.syncCollect() : null;
    this._cache = items;
    this._cacheTime = now;
    return items;
  },
  keyOf(item) {
    let { title, ...rest } = item;
    return JSON.stringify(rest);
  },

  /** Chamado pela janela (com atraso) depois de qualquer mudanca nas abas, pastas ou espacos. */
  async noteLocalChanges() {
    if (!this.engine || this._applying) {
      return;
    }
    this._cache = null;
    let items = this.collect();
    if (!items) {
      return;
    }
    let next = new Map(Object.entries(items).map(([id, it]) => [id, this.keyOf(it)]));
    if (!this._snapshot) {
      // primeira vez nesta sessao: so guarda; o primeiro sync do motor ja envia tudo
      this._snapshot = next;
      return;
    }
    let changed = [];
    for (let [id, key] of next) {
      if (this._snapshot.get(id) !== key) {
        changed.push(id);
      }
    }
    for (let id of this._snapshot.keys()) {
      if (!next.has(id)) {
        changed.push(id); // apagado: vai como registro "deleted"
      }
    }
    this._snapshot = next;
    if (!changed.length) {
      return;
    }
    let tracker = this.engine._tracker;
    for (let id of changed) {
      await tracker.addChangedID(id);
    }
    tracker.score += SCORE_INCREMENT_XLARGE;
  },

  async applyRemote(records) {
    let win = this.win;
    if (!win) {
      throw new Error("Liz: nenhuma janela pronta para aplicar o Sync");
    }
    let list = records.map(r => ({ id: r.id, deleted: !!r.deleted, item: r.deleted ? null : r.item }));
    this._applying = true;
    try {
      await win.LizBrowser.applySync(list);
    } finally {
      this._applying = false;
      this._cache = null;
      // o que chegou agora e o estado conhecido: nao reenviar
      let items = this.collect() || {};
      this._snapshot = new Map(Object.entries(items).map(([id, it]) => [id, this.keyOf(it)]));
    }
  },

  // ---------------------------------------------------------------- registro no Sync
  ensureRegistered() {
    if (this._registering) {
      return this._registering;
    }
    let weaveSvc = Cc["@mozilla.org/weave/service;1"].getService().wrappedJSObject;
    this._registering = weaveSvc.whenLoaded().then(async () => {
      const { Weave } = ChromeUtils.importESModule("resource://services-sync/main.sys.mjs");
      let mgr = Weave.Service.engineManager;
      if (!mgr.get("lizspaces")) {
        await mgr.register(LizSpacesEngine);
      }
      this.engine = mgr.get("lizspaces");
      // busca mudancas dos outros PCs a cada minuto (o Sync normal so roda de 10 em 10 min)
      if (!this._timer) {
        this._timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
        this._timer.initWithCallback(() => this.pull(), PULL_INTERVAL_MS, Ci.nsITimer.TYPE_REPEATING_SLACK);
      }
      this.noteLocalChanges();
      this.pull();
    }).catch(e => {
      console.error("Liz: falha ao registrar o Sync de espacos", e);
      this._registering = null;
    });
    return this._registering;
  },
  pull() {
    try {
      const { Weave } = ChromeUtils.importESModule("resource://services-sync/main.sys.mjs");
      if (!this.engine?.enabled || !this.win || Weave.Status.checkSetup() === "service.client_not_configured") {
        return;
      }
      if (Weave.Service.locked) {
        return;
      }
      Weave.Service.sync({ engines: ["lizspaces"], why: "schedule" }).catch(() => {});
    } catch (e) {
      console.error("Liz: sync de espacos", e);
    }
  },
};

// ------------------------------------------------------------------ motor do Sync
function LizSpacesRecord(collection, id) {
  CryptoWrapper.call(this, collection, id);
}
LizSpacesRecord.prototype = {
  _logName: "Sync.Record.LizSpaces",
};
Object.setPrototypeOf(LizSpacesRecord.prototype, CryptoWrapper.prototype);
Utils.deferGetSet(LizSpacesRecord, "cleartext", ["item"]);

function LizSpacesStore(name, engine) {
  Store.call(this, name, engine);
}
LizSpacesStore.prototype = {
  _items() {
    let items = LizSync.collect();
    if (!items) {
      // sem janela pronta: nao arriscar apagar nada nos outros PCs
      throw new Error("Liz: janela ainda nao esta pronta");
    }
    return items;
  },
  async getAllIDs() {
    let out = {};
    for (let id of Object.keys(this._items())) {
      out[id] = true;
    }
    return out;
  },
  async changeItemID() {},
  async itemExists(id) {
    return id in this._items();
  },
  async createRecord(id, collection) {
    let rec = new LizSpacesRecord(collection, id);
    let item = this._items()[id];
    if (item) {
      rec.item = item;
    } else {
      rec.deleted = true;
    }
    return rec;
  },
  async applyIncomingBatch(records) {
    if (records.length) {
      await LizSync.applyRemote(records);
    }
    return [];
  },
  async create() {},
  async update() {},
  async remove() {},
  async wipe() {},
};
Object.setPrototypeOf(LizSpacesStore.prototype, Store.prototype);

function LizSpacesTracker(name, engine) {
  LegacyTracker.call(this, name, engine);
}
LizSpacesTracker.prototype = {};
Object.setPrototypeOf(LizSpacesTracker.prototype, LegacyTracker.prototype);

export function LizSpacesEngine(service) {
  SyncEngine.call(this, "LizSpaces", service);
}
LizSpacesEngine.prototype = {
  _storeObj: LizSpacesStore,
  _trackerObj: LizSpacesTracker,
  _recordObj: LizSpacesRecord,
  version: 1,
  syncPriority: 9,
  allowSkippedRecord: false,
};
Object.setPrototypeOf(LizSpacesEngine.prototype, SyncEngine.prototype);
