# Liz para Android

O Liz no celular: o mesmo motor do Liz Gecko (Gecko, do Firefox, via **GeckoView 161**), com a interface própria do Liz, em português e sem telemetria.

## O que tem

- **Abertura com o cubo mágico do Liz** se montando e girando, como no computador. O cubo também aparece na tela inicial vazia, no cabeçalho do espaço e na introdução, e gira quando você toca ou troca de espaço. Com "remover animações" ligado no Android, ele só fica mais lento.
- **Menu ⋮** num painel que sobe de baixo, com estes itens:
  - voltar, avançar, recarregar, compartilhar, favoritar e fixar nos Essenciais;
  - Extensões;
  - Histórico, Favoritos e Downloads;
  - Localizar na página, Site para computador, Configurações e Sair do Liz.
- **Tela de abas** (toque no contador ao lado da barra):
  - grade com miniaturas das páginas;
  - deslize um cartão para o lado para fechar a aba;
  - pastas aparecem como grupos;
  - seção recolhível *Abas inativas*;
  - contagem de rastreadores bloqueados;
  - seções Espaços, Essenciais e *Outros dispositivos* (com a Conta Mozilla).
  - Toque longo no contador abre a barra lateral.
- **Buscador da vez**: o botão redondo à esquerda do endereço pesquisa só desta vez em Google (padrão), DuckDuckGo, Bing, Startpage, Brave Search, Ecosia ou Wikipédia. Também filtra a pesquisa por favoritos, abas ou histórico.
- **Layout**: barra de endereço em cima ou embaixo, e abas na barra lateral (vertical) ou numa fileira junto da barra (horizontal). Fica em *Configurações › Aparência* e também na introdução.
- **Ícone do app**: Cubo, Cubo LGBTQIAPN+, Sapinho, Gatinho ou Cachorrinho (*Configurações › Aparência › Ícone do app*).
- **Extensões do Firefox** (addons.mozilla.org): instalar, ligar, desligar, remover e abrir os ajustes de cada uma.
- **Favoritos**: estrela no menu ⋮ e lista com busca.
- **Sincronizar com o Liz do computador** pela Conta Mozilla (*Configurações › Conta Mozilla*):
  - espaços, pastas, abas e Essenciais, no mesmo formato do Liz Gecko;
  - as abas dos outros aparelhos;
  - tudo vai criptografado de ponta a ponta.
- **Espaços** com nome e cor; **Essenciais** fixos em todos os espaços; **pastas** na barra lateral.
- **Deslizar na barra de endereço** para os lados troca de aba. Toque longo copia o endereço.
- **Espiada**: toque longo num link › *Espiar*.
- **Repouso**: abas paradas há 15 minutos saem da memória (ajustável).
- Downloads vão para a pasta *Downloads*. Câmera, microfone, localização e notificações pedem permissão.
- Pode ser o navegador padrão do Android. Proteção contra rastreamento ligada.
- [Política de privacidade](PRIVACIDADE.md) (também em *Configurações › Sobre o Liz*).

## Compilar (Windows)

```powershell
cd android
powershell -ExecutionPolicy Bypass -File build-android.ps1
```

O script instala o que faltar (Java 17 e as ferramentas do Android SDK, sem Android Studio), cria a chave de assinatura `liz-release.jks` na primeira vez e deixa os APKs em `android\dist\`:

| Arquivo | Para |
|---|---|
| `liz-android-X.Y.Z-arm64-v8a.apk` | quase todos os celulares atuais |
| `liz-android-X.Y.Z-armeabi-v7a.apk` | celulares antigos de 32 bits |
| `liz-android-X.Y.Z-x86_64.apk` | emulador |
| `liz-android-X.Y.Z.aab` | Google Play (veja `lojas/play-store.md`) |

> Guarde `liz-release.jks` e `keystore.properties` (ficam fora do git). Uma atualização só instala por cima se for assinada com a mesma chave.

## Instalar no celular

1. Passe o APK `arm64-v8a` para o celular (cabo, Google Drive, Telegram...).
2. Abra o arquivo e permita *Instalar apps desconhecidos* para o app que você usou para abrir.
3. Para usar como navegador padrão: *Configurações do Liz › Tornar o Liz o navegador padrão*.

Requer Android 8.0 ou mais novo.

As versões prontas ficam nas [Releases do GitHub](https://github.com/liz-browser/liz-browser.github.io/releases) com a tag `android-X.Y.Z` (marcadas como pré-lançamento, para não virarem a versão "mais nova" do Liz do computador), junto do `SHA256SUMS`. A página do Android no site é https://liz-browser.github.io/#android.

## Lojas

- Metadados (textos, ícone e prints em pt-BR e en-US) no formato fastlane: `fastlane/metadata/android/`.
- IzzyOnDroid (repositório F-Droid que usa o APK da Release): `lojas/izzyondroid.md`.
- F-Droid oficial: `lojas/fdroid.md`.
- Google Play: `lojas/play-store.md`.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Tela, barra lateral, paleta, menu, tela de abas, extensões | `app/src/main/java/.../MainActivity.kt` |
| Sync com a Conta Mozilla (coleção `lizspaces`) | `LizSync.kt` |
| Cubo animado | `LizCubeView.kt` |
| Ícones vetoriais e logos do app | `Icons.kt` (gerar ícones: `tools/gerar-icones.ps1`) |
| Dados salvos (espaços, abas, Essenciais, histórico) | `Model.kt` |
| Motor e proteção contra rastreamento | `LizApp.kt` |
| Janelas das páginas (alert, select, arquivos, login) | `Prompts.kt` |
| Versão do GeckoView (fixada numa compilação exata) | `gradle.properties` (`geckoviewVersion`) |
| Versão do app | `app/build.gradle.kts` (`versionCode`, `versionName`) |

Quando o Liz Gecko mudar de versão do Firefox, troque `geckoviewVersion` por uma compilação da mesma versão principal (a lista está em https://maven.mozilla.org/maven2/org/mozilla/geckoview/geckoview/maven-metadata.xml).
