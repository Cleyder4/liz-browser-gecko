# Como contribuir

Obrigado por querer melhorar o Liz! Qualquer ajuda vale: relatar bug, sugerir função, traduzir, testar no seu sistema ou mandar código.

## Relatar um problema

Abra uma *Issue* com:
- sistema (Windows/Linux e versão) e versão do Liz (menu ⋯ → *Menu do Liz…* → *Novidades*, ou `liz.js` → `VERSION`);
- o que você fez, o que esperava e o que aconteceu;
- se possível, um print e o que aparece no Console do Navegador (`Ctrl+Shift+J`), linhas que começam com `Liz:`.

## Mandar código

1. Faça um fork e crie um branch (`git checkout -b minha-melhoria`).
2. Mexa em `branding/liz/` (quase tudo está em `liz.js` e `liz.css`).
3. Teste num build local (veja o README). Para mudanças só em JS/CSS: `python3 scripts/apply.py ...` e `./mach build faster && ./mach run`.
4. Abra um Pull Request explicando o que mudou e como testou. O workflow *Verificar* confere a sintaxe.

### Regras do código

- Tudo do Liz fica no objeto `LizBrowser` (`liz.js`). Cada função nova tem um `init...()` chamado por `this.safe("nome", ...)` no `init()`, assim um erro não derruba o resto da interface.
- Ajustes novos se chamam `liz.<area>.<nome>` e ganham valor padrão em `branding/liz/pref/firefox-branding.js`, com um comentário.
- Textos da interface em português do Brasil.
- Não altere o código C++/Rust do Firefox. Se for inevitável, coloque a mudança em `scripts/apply.py` (com um marcador para rodar mais de uma vez sem duplicar).
- Comentários curtos, em português, explicando o *porquê*.
- Ao copiar ideia ou código de outro projeto (por exemplo o Zen), confira se a licença é compatível com a MPL 2.0 e cite a origem no arquivo.

## Atualizar o Firefox

1. Troque a versão em `FIREFOX_VERSION` (veja https://archive.mozilla.org/pub/firefox/releases/).
2. Se quiser, atualize `L10N_REVISION` com um commit recente de https://github.com/mozilla-l10n/firefox-l10n.
3. Rode `fetch-source.py` e `apply.py`. Se o `apply.py` disser que não achou o ponto de inserção, ajuste o texto procurado.
4. Compile e teste espaços, pastas, modo compacto, biblioteca e sync.

## Versões

O número da versão é `VERSION` em `liz.js` (`MAIOR.MENOR.CORREÇÃO`). Descreva cada versão no `CHANGELOG.md`; a seção vira o texto da Release.
