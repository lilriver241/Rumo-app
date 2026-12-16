# Rumo

App pessoal para acompanhar investimentos, simular compras e testar regras de trading com preços reais. Não é uma corretora e não envia ordens.

Feita com Expo (SDK 58), React Native e TypeScript, com Expo Router. Corre em iOS, Android e web. Os dados ficam no dispositivo (AsyncStorage, chave `rumo:v2`), sem servidor nem contas.

A versão anterior, com orçamento, crédito habitação e metas, está na ramificação `com-financas-pessoais`.

## Ecrãs

| Ecrã | O que faz |
| --- | --- |
| Carteira | Valor total, evolução, posições, favoritos, imposto estimado e atividade, na conta simulada ou na real |
| Mercados | Pesquisa, filtros e maiores variações |
| Ativo | Gráfico de linha ou velas, posição, números, teste de regras, IA, comprar e vender |
| Negociar (botão do meio) | Simula a ordem com custos e cenários; na conta real, regista o que já foi feito na corretora |
| Ticket | Talão de cada operação, sempre marcado como simulação ou registo pessoal |
| Sinais | Estado da regra escolhida nos favoritos e na carteira, ou em todos os ativos |
| Aprender | Artigos curtos e podcasts |
| Definições | Cópia de segurança, custos da corretora, conta simulada e IA |

## Correr

```bash
npm install
npx expo start          # Expo Go no telemóvel, ou "w" para web
npm test                # testes da lógica (vitest)
npm run typecheck
npm run build:web       # exporta a versão web para dist/
```

## Onde está a lógica

- `data/watchlist.json`: ativos seguidos (símbolos do Yahoo Finance, em EUR ou USD).
- `scripts/fetch-market.mjs`: descarrega e valida as cotações no GitHub Actions.
- `src/lib/market.ts`: indicadores, estatísticas e pesquisa.
- `src/lib/strategy.ts`: regras, sinais e teste com o histórico. Sinal no fecho, operação na abertura seguinte, com custos, dividendos e imposto.
- `src/lib/portfolio.ts`: posições, valor em euros, imposto estimado, evolução e comparação com o VWCE.
- `src/lib/order.ts`: simulador de ordens. `src/lib/ticket.ts`: ticket.
- `src/lib/tax.ts`: mais-valias (28%, redução por tempo de detenção, cripto isenta a partir de 365 dias). Rever todos os anos.
- `src/lib/backup.ts`: cópia de segurança e passagem dos dados da versão antiga.

## Publicação

Cada push para `main` publica em GitHub Pages (`.github/workflows/pages.yml`). As cotações são pedidas de meia em meia hora nos dias úteis, mas o GitHub pode atrasar ou saltar execuções.

No iPhone: abrir o endereço no Safari, Partilhar, "Adicionar ao ecrã principal".
