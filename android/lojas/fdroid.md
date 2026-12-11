# F-Droid (repositório oficial)

O repositório oficial do F-Droid compila cada app a partir do código-fonte, nos servidores dele, e não aceita bibliotecas binárias prontas. O Liz usa o GeckoView baixado pronto do Maven da Mozilla, então **hoje ele não entra no F-Droid oficial**: os navegadores com GeckoView que estão lá (Fennec F-Droid, IronFox) compilam o próprio GeckoView do código do Firefox, o que leva horas e exige uma receita de build grande.

O caminho recomendado agora é o **IzzyOnDroid** (veja `izzyondroid.md`): o app aparece igual no app F-Droid para quem adicionar o repositório do IzzyOnDroid, e no Droid-ify e no Neo Store ele já vem ligado.

## Se um dia quiser o F-Droid oficial

1. Trocar a dependência `org.mozilla.geckoview:geckoview` por um GeckoView compilado do código (como faz o IronFox: https://gitlab.com/ironfoxoss/IronFox).
2. Abrir um pedido ("Request For Packaging") em https://gitlab.com/fdroid/rfp/-/issues/new com:

```
* Name: Liz Browser
* Package: io.github.lizbrowser.mobile
* Source: https://github.com/liz-browser/liz-browser.github.io/tree/main/android
* License: MPL-2.0
* Category: Internet
* Summary: Firefox-based browser with spaces, Essentials and sync with Liz on desktop
* Note: GeckoView is currently a prebuilt Maven dependency (org.mozilla.geckoview:geckoview:161.0.20261130185826).
```

3. Ou mandar a receita direto em https://gitlab.com/fdroid/fdroiddata (arquivo `metadata/io.github.lizbrowser.mobile.yml`).

Os metadados (`android/fastlane/metadata/android/`) já estão no formato que o F-Droid lê.
