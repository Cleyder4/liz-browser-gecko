# Privacy policy

*Política de privacidade do Liz Browser. Resumo em português no fim.*

Last updated: 9 December 2026.

Liz Browser (Liz Browser Gecko) is a free, open source web browser built on Mozilla Firefox. The Liz project does not run any server that receives data from the browser, does not collect personal data and does not sell or share data with anyone.

## What Liz turns off

Compared with Firefox, Liz ships with these turned off by default: telemetry and data reporting (`toolkit.telemetry.*`, `datareporting.*`), studies and experiments (Normandy, Shield), automatic crash report submission, sponsored tiles and suggestions, Firefox Suggest data, Pocket and the local AI features. You can review every default in [`branding/liz/pref/firefox-branding.js`](branding/liz/pref/firefox-branding.js).

## Connections Liz can make

| Connection | When | Data sent | How to turn it off |
|---|---|---|---|
| Websites you visit | When you open a page | What any browser sends (address, cookies of that site, IP address) | Not applicable |
| Your search engine (Google by default) | When you search from the address bar | Your search text; search suggestions while typing | *Settings › Search* (change engine or turn off suggestions) |
| GitHub (`api.github.com`, `github.com`) | Update check at start-up and when you click *Check for updates* | A normal web request: no account, cookies or browsing data | `about:config` → `liz.update.auto` = `false` |
| Mozilla Accounts and Firefox Sync | Only if you sign in to a Firefox Account | Your account data and, encrypted end-to-end, the items you choose to sync (including Liz spaces) | Do not sign in, or sign out in *Settings › Sync* |
| Mozilla Remote Settings and add-on blocklist | In the background, as in Firefox | Requests for security lists (certificate revocation, blocked add-ons) | Not recommended; can be changed in `about:config` |
| addons.mozilla.org | When you browse or install add-ons and when installed add-ons check for updates | Add-on ids and versions | *Add-ons › ⚙ › Update add-ons automatically* |
| Widevine module (Google, via Mozilla) | Downloaded automatically, as in Firefox, so protected video (streaming services) can play | Download request only | *Settings › General › Play DRM-controlled content* |
| Translation models (Mozilla) | The first time you translate a page into a language | Download of the language model; the page text stays on your computer | *Settings › General › Translations* |

Liz sends the *Global Privacy Control* signal to websites by default.

## Data stored on your computer

Your profile (history, bookmarks, passwords, spaces, settings) is stored only on your computer, in `%APPDATA%\Mozilla\Liz` on Windows and in the `liz` folder under `~/.mozilla` or `~/.config/mozilla` on Linux (open `about:profiles` to see the exact path). Uninstalling Liz keeps the profile so you do not lose data; delete that folder to remove it.

## Third-party services

When you use the services above, their own policies apply: [Mozilla](https://www.mozilla.org/privacy/firefox/), [Google](https://policies.google.com/privacy) (or the search engine you choose) and [GitHub](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

## Contact

Questions or concerns: open an [issue](https://github.com/liz-browser/liz-browser.github.io/issues).

---

## Resumo em português

O Liz não tem servidor próprio que receba dados do navegador, não coleta dados pessoais e não vende nem compartilha nada. Ele vem com telemetria, estudos, envio automático de erros, anúncios, Pocket e IA local desligados.

Ele só se conecta aos sites que você abre e aos serviços que você usa: o buscador (Google por padrão), o GitHub para procurar atualizações (desliga com `liz.update.auto` = `false` no `about:config`), a Conta Firefox se você entrar nela, as listas de segurança do Firefox, o site de extensões da Mozilla os modelos de tradução (a tradução acontece no seu PC) e o módulo Widevine para vídeos protegidos. Seus dados ficam só no seu computador, em `%APPDATA%\Mozilla\Liz` no Windows e na pasta `liz` dentro de `~/.mozilla` ou `~/.config/mozilla` no Linux (o `about:profiles` mostra o caminho).
