# Assinatura de código (SignPath)

Arquivos e passos para assinar o instalador do Windows pela [SignPath Foundation](https://signpath.org). A política pública está em [`CODE_SIGNING_POLICY.md`](../CODE_SIGNING_POLICY.md).

## Depois da aprovação

1. **Na SignPath** (o projeto é criado por eles na aprovação):
   - Projeto `liz-browser`, ligado ao repositório `liz-browser/liz-browser.github.io`.
   - *Trusted Build Systems*: adicione **GitHub.com** e ligue ao projeto.
   - *Artifact Configuration*: cole [`artifact-configuration.xml`](artifact-configuration.xml) e use como padrão (slug `initial`).
   - *Signing Policy* `release-signing`: aprovação manual obrigatória (*Approvers*: Cleyder4) e estas regras:
     ```yaml
     github-build-policies:
       disallow_reruns: true
       runners:
         required_github_hosted: true
     ```
   - Crie um usuário de CI (*CI user*) com permissão de *Submitter* na política e copie o API token.
2. **No GitHub** (*Settings › Secrets and variables › Actions*):
   - Secret `SIGNPATH_API_TOKEN` = o token do usuário de CI.
   - Variável `SIGNPATH_ORGANIZATION_ID` = o ID da organização na SignPath.
   - Variável `LIZ_WINDOWS_CI` = `true` (as tags passam a compilar o Windows no Actions).
   - Se os nomes na SignPath forem outros: `SIGNPATH_PROJECT_SLUG`, `SIGNPATH_POLICY_SLUG`, `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG`.
   - Deixe `LIZ_WINDOWS_RUNNER` vazio: a SignPath só aceita builds feitos em runners do GitHub.
3. **Lançar uma versão:** a tag `vX.Y.Z` compila o Windows e o Linux; o job `sign-windows` manda o instalador para a SignPath e espera a aprovação (até ~5 h). Aprove em <https://app.signpath.io>, e a Release recebe o instalador assinado.

A partir daí, o instalador do Windows deixa de ser publicado a partir do PC (`scripts/gerar-instalador.sh`): só o compilado pelo Actions é assinado.

## Requisitos que a SignPath confere

- Autenticação em dois fatores no GitHub e na SignPath para todos da equipe.
- Seção ou link "Code signing policy" no site e na página de download (feito: rodapé do site, README e notas das Releases).
- Os dados do instalador (Propriedades › Detalhes) com o nome do projeto: o workflow troca "Firefox/Mozilla" do 7-Zip SFX por "Liz Browser Gecko" e a versão do Liz.
