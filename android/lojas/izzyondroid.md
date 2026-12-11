# Pedido de inclusão no IzzyOnDroid

O [IzzyOnDroid](https://apt.izzysoft.de/fdroid/) é um repositório F-Droid que pega o APK pronto da Release do GitHub (não compila do código). É o caminho mais rápido para o Liz aparecer no app F-Droid, no Droid-ify e no Neo Store, com atualização automática.

## O que o IzzyOnDroid exige e como o Liz atende

| Exigência | Situação do Liz |
|---|---|
| Código aberto com licença livre | MPL-2.0 (`LICENSE` na raiz do repositório) |
| APK assinado anexado a cada Release do GitHub | Releases `android-X.Y.Z` com os APKs por arquitetura |
| `versionCode` aumentando a cada versão | `app/build.gradle.kts` |
| Metadados no formato fastlane | `android/fastlane/metadata/android/` (pt-BR e en-US) |
| Sem bibliotecas proprietárias nem rastreadores | Só GeckoView (MPL-2.0) e AndroidX (Apache-2.0); sem Google Play Services, sem telemetria |
| Tamanho do APK | ~95 a 103 MB por arquitetura, por causa do GeckoView. O limite padrão do IzzyOnDroid é menor; navegadores costumam ganhar exceção, e o pedido abaixo já pede isso |

## Como pedir

1. Entre (ou crie uma conta) no GitLab: https://gitlab.com
2. Abra https://gitlab.com/IzzyOnDroid/repo/-/issues/new e escolha o modelo **"Inclusion request"** se aparecer.
3. Use o título e o texto abaixo.

**Título:** `Inclusion request: Liz Browser (io.github.lizbrowser.mobile)`

```
Hi! I'd like to request the inclusion of Liz Browser for Android.

* App name: Liz Browser
* Package name: io.github.lizbrowser.mobile
* Source code: https://github.com/liz-browser/liz-browser.github.io/tree/main/android
* License: MPL-2.0
* Releases (APK per ABI attached): https://github.com/liz-browser/liz-browser.github.io/releases (tags android-X.Y.Z, marked as pre-release because the same repository also publishes the desktop browser)
* APK names: liz-android-X.Y.Z-arm64-v8a.apk, liz-android-X.Y.Z-armeabi-v7a.apk, liz-android-X.Y.Z-x86_64.apk
* Fastlane metadata: android/fastlane/metadata/android (pt-BR, en-US)
* Website: https://liz-browser.github.io
* Privacy policy: https://liz-browser.github.io/privacidade.html

Description: a Firefox-based (GeckoView) web browser with spaces, Essentials, folders, a tab screen with thumbnails, Firefox extensions and optional end-to-end encrypted sync with Liz Browser for desktop through a Mozilla account. No ads, no telemetry, no Google Play Services.

Dependencies: GeckoView 161 (org.mozilla.geckoview, MPL-2.0) and AndroidX only.

The APKs are about 95-103 MB each because of GeckoView, like other GeckoView browsers. Could you please allow the larger size for this app? Pre-releases should be included (all Android releases are tagged android-X.Y.Z and marked as pre-release so they don't become the "latest" release of the desktop browser in the same repository).

I'm the developer. Thank you!
```

## Depois de aceito

- Cada Release nova `android-X.Y.Z` com APKs e `versionCode` maior é pega sozinha em até um dia.
- Mantenha a mesma chave de assinatura (`liz-release.jks`): o IzzyOnDroid confere a assinatura.
- O IzzyOnDroid pode pedir as "reproducible builds": o GeckoView já está fixado numa compilação exata em `gradle.properties` para isso.
