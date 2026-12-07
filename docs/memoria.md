# Memória: Liz Gecko x Liz (WebView2)

Medido em 07/12/2026, por volta das 09:35, no mesmo PC (16 GB de RAM), com as mesmas 5 abas abertas:
Google (busca), GitHub, Wikipédia (Brasil), YouTube e Discord. Espera de 75 a 80 s depois de abrir, média de 3 leituras.
Soma de todos os processos de cada navegador (o Liz atual inclui os processos do WebView2).

| Navegador | Situação | Processos | Memória privada | Working set |
|---|---|---|---|---|
| Liz Gecko (Firefox 161) | só a página inicial | 10 | ~700 MB | ~860 MB |
| Liz Gecko (Firefox 161) | com as 5 abas | 16 | ~1.430 MB | ~1.730 MB |
| Liz (WebView2) | aberto, com a sessão do dia a dia | 13 | ~330 MB | ~215 MB |
| Liz (WebView2) | com as mesmas 5 abas a mais | 19 | ~1.385 MB | ~1.420 MB |

## O que isso quer dizer

- **Com as mesmas abas, os dois ficam parecidos: ~1,4 GB.** O Gecko gastou só ~50 MB a mais.
- **Custo de cada aba nova:** o Gecko somou ~730 MB pelas 5 abas; o Liz atual somou ~1.050 MB. Por aba, o Gecko gasta menos.
- **Custo fixo:** o Gecko já começa com ~700 MB (interface, GPU, rede, extensões e IA local do Firefox). O Liz atual começa menor porque a interface é leve e o WebView2 só cresce quando abre páginas.
- Com muitas abas, o Gecko tende a ganhar; com poucas abas, o Liz atual gasta menos.
- O Gecko também descarrega abas paradas quando a memória aperta (ajuste já ligado no Liz Gecko).

## Como foi medido e limites

- O Liz Gecko foi aberto num perfil temporário (sem os seus dados) e fechado depois.
- Aberto pelo terminal de automação, o Liz atual (como qualquer app WebView2) fecha com erro 0x80070490; por isso as 5 abas foram abertas no Liz que já estava aberto, e a medida é a diferença. **As 5 abas de teste ficaram no espaço atual do Liz de sempre; pode fechá-las.**
- "Memória privada" é o que só o navegador usa. "Working set" inclui partes compartilhadas, então somar processos conta algumas coisas duas vezes.
- Script: `scripts/medir-memoria.ps1`.

# Memória: Liz Gecko 1.3.2 x Zen 1.25.1b

Medido em 07/12/2026, por volta das 17:50, no mesmo PC, com cada navegador num perfil temporário novo
(sem extensões nem dados do dia a dia). Espera de 75 s depois de abrir, média de 3 leituras, 2 rodadas.
Script: `scripts/local/comparar-zen.ps1`.

| Navegador | Abas | Processos | Memória privada | Working set |
|---|---|---|---|---|
| Liz Gecko | 1 (Wikipédia) | 10–12 | ~775 MB | ~910 MB |
| Zen | 1 (Wikipédia) | 15 | ~1.375 MB | ~1.405 MB |
| Liz Gecko | 5 | 15 | ~1.385 MB | ~1.605 MB |
| Zen | 5 | 25 | ~2.275 MB | ~2.560 MB |

Com o mesmo motor (Firefox), o Liz gastou ~44% menos memória com 1 aba e ~39% menos com 5 abas,
e abriu menos processos (limite de 6 processos de página, sem telemetria, IA local e Pocket desligados).
