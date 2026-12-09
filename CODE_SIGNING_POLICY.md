# Code signing policy

*Política de assinatura de código do Liz Browser. Resumo em português no fim.*

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

> **Status:** the application to the SignPath Foundation open source program has been submitted. Until it is approved, Liz Browser releases are **not** code-signed. This page describes the process that applies once signing is active.

## What is signed

Only the Windows installer of Liz Browser Gecko published on this repository's [Releases](https://github.com/liz-browser/liz-browser.github.io/releases) page:

- `liz-gecko-X.Y.Z-windows-x64-setup.exe`

Nothing else is signed with the SignPath Foundation certificate: no third-party programs, no builds made outside this repository, and no files published anywhere else.

## How a release is built and signed

1. Every signed binary is built from the public source in this repository by the [`Release` workflow](.github/workflows/release.yml), on GitHub-hosted runners only.
2. The workflow downloads the unmodified Firefox source (the version in [`FIREFOX_VERSION`](FIREFOX_VERSION)) from Mozilla's official archive, applies Liz with [`scripts/apply.py`](scripts/apply.py) and compiles it with Mozilla's own build system (`mach`).
3. The unsigned installer is uploaded as a GitHub Actions artifact and sent to SignPath with [`signpath/github-action-submit-signing-request`](https://github.com/signpath/github-action-submit-signing-request). SignPath checks that the artifact came from this repository and this workflow run.
4. A project approver reviews and **manually approves every signing request** in SignPath. Nothing is signed automatically.
5. The signed installer is attached to the GitHub Release, together with `SHA256SUMS` checksums.

Installers built on a personal computer are never sent for signing.

## Team roles

Liz Browser is currently maintained by one person. All roles require multi-factor authentication on GitHub and on SignPath.

| Role | Who | What they can do |
|---|---|---|
| Committers and reviewers | [Members of the liz-browser organization](https://github.com/orgs/liz-browser/people) (today: [@Cleyder4](https://github.com/Cleyder4)) | Change the source code directly and review every pull request from outside contributors before it is merged. |
| Approvers | [Owners of the liz-browser organization](https://github.com/orgs/liz-browser/people?query=role%3Aowner) (today: [@Cleyder4](https://github.com/Cleyder4)) | Approve each signing request in SignPath. |

Contributions from people outside the team are accepted only through pull requests reviewed by a reviewer.

## Privacy

Liz Browser has its own [privacy policy](PRIVACY.md). In short: Liz does not collect or sell personal data, and telemetry, data reporting, studies (Normandy), sponsored content and Pocket are turned off. Like any web browser, it connects to the websites you open and to the services you choose to use (search engine, Firefox Account, add-ons). It also checks GitHub for new Liz versions and uses a few Firefox security services (certificate revocation and add-on blocklists). The privacy policy lists every connection and how to turn each one off.

## Install and uninstall

The installer asks before installing and shows where it installs. Liz can be removed at any time from *Windows Settings › Apps › Installed apps › Liz Browser Gecko › Uninstall*, or by running `uninstall\helper.exe` in the install folder. On Linux, delete the folder created by `install.sh` and the `liz-gecko.desktop` launcher in `~/.local/share/applications`.

## Reporting a problem

If you believe a signed Liz binary is malicious, was not built from this repository, or violates this policy, open an [issue](https://github.com/liz-browser/liz-browser.github.io/issues) or contact the SignPath Foundation at <https://signpath.org>.

---

## Resumo em português

A assinatura de código do Liz é feita de graça pela [SignPath.io](https://about.signpath.io), com certificado da [SignPath Foundation](https://signpath.org). Enquanto o pedido não for aprovado, as versões saem sem assinatura.

- **O que é assinado:** só o instalador do Windows (`liz-gecko-X.Y.Z-windows-x64-setup.exe`) publicado nas Releases deste repositório.
- **Como:** o instalador é compilado pelo GitHub Actions a partir deste código, enviado à SignPath, e cada assinatura é aprovada à mão por um aprovador. Instaladores compilados num PC nunca são assinados.
- **Papéis:** membros da organização liz-browser mexem no código e revisam pull requests; os donos da organização aprovam as assinaturas. Hoje os dois papéis são do [@Cleyder4](https://github.com/Cleyder4), com autenticação em dois fatores.
- **Privacidade:** o Liz não coleta nem vende dados pessoais e vem sem telemetria. Veja a [política de privacidade](PRIVACY.md), com cada conexão que ele faz e como desligar.
- **Desinstalar:** *Configurações do Windows › Aplicativos › Liz Browser Gecko › Desinstalar*.
