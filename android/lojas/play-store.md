# Como colocar o Liz na Google Play

Resumo: precisa de uma conta de desenvolvedor do Google (US$ 25, pagos uma vez), da política de privacidade (já pronta) e do arquivo AAB que o `build-android.ps1` já gera.

## 1. Conta de desenvolvedor

1. Entre em https://play.google.com/console com a sua conta Google.
2. Escolha conta **pessoal**, pague a taxa única de US$ 25 e confirme a identidade (documento com foto). A verificação leva de alguns dias a algumas semanas.
3. Contas pessoais novas precisam fazer um **teste fechado com pelo menos 12 testadores por 14 dias seguidos** antes de liberar o app para todo mundo. Dá para chamar amigos: eles só precisam de um e-mail do Google.

## 2. Criar o app

1. *Criar app*: nome "Liz Browser", idioma padrão português (Brasil), app gratuito.
2. *Configurar o app* (painel pede um por um):
   - **Política de privacidade**: `https://liz-browser.github.io/privacidade.html`
   - **Acesso ao app**: todas as funções sem login.
   - **Anúncios**: não tem.
   - **Classificação do conteúdo**: questionário; navegador = categoria "Utilitário, produtividade, comunicação ou outro".
   - **Público-alvo**: 13 anos ou mais (navegadores abrem qualquer site).
   - **Segurança dos dados**: não coleta nem compartilha dados. Os dados do Sync são criptografados de ponta a ponta e vão para a Mozilla só se o usuário entrar na conta.
   - **App de navegação**: marcar que é um navegador.
3. *Página da loja*: use os textos de `android/fastlane/metadata/android/pt-BR/` (título, descrição curta e completa), o ícone `images/icon.png` (512×512), os prints de `images/phoneScreenshots/` e um banner de 1024×500.

## 3. Enviar o AAB

1. Rode `build-android.ps1`. Ele deixa `android\dist\liz-android-X.Y.Z.aab`.
2. Na primeira vez, aceite a **Assinatura de apps do Google Play** e escolha *usar a chave que eu já tenho* (envie a `liz-release.jks` pelo assistente da Play, com a ferramenta PEPK que ele indica). Assim o APK do GitHub e o da Play têm a mesma assinatura e um atualiza o outro.
3. *Testes › Teste fechado › Criar versão*: envie o AAB, cole as notas de `changelogs/<versionCode>.txt`, adicione os testadores e publique.
4. Depois dos 14 dias com 12 testadores, peça o acesso de produção e publique em *Produção*.

## Cada versão nova

Aumente `versionCode` e `versionName` em `app/build.gradle.kts`, rode `build-android.ps1`, envie o AAB novo e escreva `changelogs/<versionCode>.txt`.
