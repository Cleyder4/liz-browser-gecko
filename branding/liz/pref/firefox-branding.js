/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Preferencias padrao do Liz (fork do Firefox). O usuario pode mudar tudo em
// Configuracoes ou em about:config; estes sao so os valores iniciais.

// ---- Marca e paginas iniciais
pref("startup.homepage_override_url", "");
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");
pref("browser.aboutwelcome.enabled", false);
pref("app.update.url.manual", "");
pref("app.update.url.details", "");
pref("devtools.selfxss.count", 5);

// ---- Visual no estilo do Zen: abas verticais, barra lateral, tela dividida
pref("sidebar.revamp", true);
pref("sidebar.verticalTabs", true);
pref("sidebar.visibility", "always-show");      // "expand-on-hover" = modo compacto
pref("sidebar.expandOnHover", true);
pref("sidebar.main.tools", "history,bookmarks");
pref("browser.tabs.groups.enabled", true);
pref("browser.tabs.splitView.enabled", true);
pref("browser.toolbars.bookmarks.visibility", "never");
pref("browser.compactmode.show", true);
pref("browser.uidensity", 0);
pref("browser.tabs.inTitlebar", 1);
pref("browser.startup.page", 3);                 // reabrir as abas da ultima vez
pref("toolkit.legacyUserProfileCustomizations.stylesheets", true); // permite userChrome.css (temas)
pref("svg.context-properties.content.enabled", true);
pref("browser.ml.chat.enabled", false);
pref("browser.tabs.groups.smart.enabled", false);   // sem IA para nomear grupos
pref("browser.ml.linkPreview.enabled", false);

// ---- Memoria e desempenho
pref("browser.tabs.unloadOnLowMemory", true);
pref("browser.tabs.min_inactive_duration_before_unload", 300000); // 5 min
pref("browser.sessionhistory.max_total_viewers", 1);  // so 1 pagina antiga guardada em memoria (Voltar instantaneo)
pref("dom.ipc.processCount", 6);                     // menos processos de pagina
pref("dom.ipc.processPrelaunch.enabled", false);    // sem processo de reserva (uns 20-40 MB a menos)
pref("dom.ipc.processCount.webIsolated", 1);        // abas do mesmo site dividem um processo (sites diferentes continuam separados)
pref("liz.tabs.autoUnloadMinutes", 15);             // abas paradas ha 15 min vao para o repouso (liz.js)
pref("browser.sessionstore.interval", 30000);        // grava a sessao a cada 30 s (menos disco)
pref("browser.cache.memory.capacity", 32768);        // ate 32 MB de cache em memoria (o resto fica no disco)
pref("image.mem.decode_bytes_at_a_time", 65536);
pref("gfx.webrender.all", true);
// 1.4.0: menos trabalho em segundo plano, sem deixar a navegacao mais lenta
pref("browser.ml.enable", false);                         // motor de IA local desligado (a traducao usa outro motor)
pref("browser.tabs.hoverPreview.showThumbnails", false);  // a previa da aba mostra so o nome, sem tirar foto da pagina
pref("browser.urlbar.quicksuggest.enabled", false);       // nao baixa nem guarda a base de sugestoes patrocinadas
pref("browser.urlbar.trending.featureGate", false);
pref("browser.urlbar.weather.featureGate", false);
pref("browser.urlbar.addons.featureGate", false);
pref("browser.urlbar.mdn.featureGate", false);
pref("browser.urlbar.yelp.featureGate", false);
pref("browser.urlbar.fakespot.featureGate", false);
pref("browser.topsites.contile.enabled", false);
pref("browser.search.serpEventTelemetryCategorization.enabled", false);
pref("messaging-system.rsexperimentloader.enabled", false); // sem experimentos da Mozilla baixados em segundo plano

// ---- Privacidade: sem telemetria, estudos ou anuncios
pref("datareporting.healthreport.uploadEnabled", false);
pref("datareporting.policy.dataSubmissionEnabled", false);
pref("datareporting.usage.uploadEnabled", false);
pref("toolkit.telemetry.enabled", false);
pref("toolkit.telemetry.unified", false);
pref("toolkit.telemetry.archive.enabled", false);
pref("app.shield.optoutstudies.enabled", false);
pref("app.normandy.enabled", false);
pref("browser.discovery.enabled", false);
pref("browser.crashReports.unsubmittedCheck.autoSubmit2", false);
pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
pref("browser.newtabpage.activity-stream.telemetry", false);
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.urlbar.suggest.quicksuggest.sponsored", false);
pref("browser.urlbar.suggest.quicksuggest.nonsponsored", false);
pref("extensions.pocket.enabled", false);
pref("browser.contentblocking.category", "standard");
pref("privacy.globalprivacycontrol.enabled", true);

// ---- Compatibilidade com sites: o "user agent" leva o "Firefox/161.0" (sem ele, o Google e outros
// sites nao reconhecem o navegador e mandam a versao simples/antiga da pagina, como no Linux)
pref("general.useragent.compatMode.firefox", true);

// ---- Idioma: interface e paginas em portugues do Brasil
pref("intl.locale.requested", "pt-BR");
pref("intl.accept_languages", "pt-BR, pt, en-US, en");
pref("browser.translations.automaticallyPopup", true);

// ---- Nao pedir para ser o navegador padrao (o Liz atual continua como esta)
pref("browser.shell.checkDefaultBrowser", false);
pref("browser.shell.skipDefaultBrowserCheckOnFirstRun", true);
pref("browser.startup.upgradeDialog.enabled", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);

// ---- Funcoes do Liz (barra lateral estilo Zen)
pref("liz.ui.enabled", true);
pref("liz.ui.logo", "cube");            // "cube" ou "pride" (cubo LGBTQIAPN+)
pref("liz.spaces", "");                  // lista de espacos (JSON), criada no primeiro uso
pref("liz.essentials.seeded", false);
pref("liz.updates.version", "");
pref("liz.urlbar.inSidebar", true);      // barra de endereco dentro da barra lateral, como no Zen

// ---- Nova aba vazia, como no Zen (a pagina de atalhos do Firefox nao carrega nesta compilacao;
//      sem ela tambem sobra um processo a menos na memoria). Ctrl+T foca a barra de endereco.
pref("browser.newtabpage.enabled", false);
pref("browser.startup.homepage", "about:blank");

// ---- Liz 1.1: atualizador (procura em Documentos\liz-gecko\dist), paleta no Ctrl+T
pref("liz.update.auto", true);
pref("liz.update.source", "");
pref("liz.update.repo", "liz-browser/liz-browser.github.io");             // "dono/repositorio" no GitHub (o CI preenche ao compilar)
pref("liz.palette.ctrlT", true);

// ---- Liz 1.1: espelhar espacos, pastas e abas entre PCs pela Conta Firefox
pref("liz.sync.spaces", true);
pref("services.sync.engine.lizspaces", true);

// ---- Liz 1.1.3: botoes da janela no canto superior direito ("fixed" ou "hover")
pref("liz.windowControls", "hover");

// ---- Liz 1.3: funcoes do Zen
pref("liz.glance.enabled", true);        // Alt+clique num link abre uma "espiada" flutuante
pref("liz.tabs.rename", true);           // clique duplo no nome da aba para renomear
pref("liz.media.widget", true);          // controle da midia tocando, no pe da barra lateral
pref("liz.shortcuts.zen", true);         // Ctrl+Shift+C copia o endereco, Ctrl+Alt+Q/E troca de espaco etc.
pref("browser.ctrlTab.sortByRecentlyUsed", true); // Ctrl+Tab na ordem de uso, como no Zen
pref("browser.shell.customIcon.enabled", true);          // Configuracoes > Aparencia > Mais icones (icones do Liz)
pref("liz.palette.newTabButton", true);  // o botao "Nova aba" abre a caixa de pesquisa (como no Zen)

// 1.4.4: VPN embutida do Firefox (gratis, 50 GB por mes, entra com a conta Mozilla)
pref("browser.ipProtection.enabled", true);
