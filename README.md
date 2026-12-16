# Rumo

App pessoal de finanças para Portugal: orçamento do mês, simulador de crédito habitação e comparador de poupança, ligados pelo objetivo de comprar casa.

Feita com Expo (SDK 58), React Native e TypeScript, com Expo Router. Corre em iOS, Android e web. Nesta fase é só para uso pessoal: os dados ficam no dispositivo (AsyncStorage), sem servidor nem contas.

## Ecrãs

| Separador | O que faz |
| --- | --- |
| Início | Saúde financeira, gráfico de quando chegas à entrada da casa, dinheiro livre do mês, indicadores e próximos passos |
| Orçamento | Rendimento, gasto por categoria face ao orçamento, importação de extrato CSV (`data;descrição;valor`) |
| Casa | Prestação, cenários de Euribor ±1 p.p., gráfico da Euribor 2026, capital vs juros por ano, amortizar ou investir, TAN, TAEG, MTIC, taxa de esforço, IMT e Imposto do Selo |
| Metas | Casa, fundo de emergência e outras metas, com o dinheiro livre do mês depois de despesas e metas |
| Investir | Mercados (velas, médias, RSI), Sinais (regra escolhida em todos os ativos), Carteira (operações reais ou simuladas registadas à mão), Aprender e Comparar (depósito, Certificados de Aforro, PPR e ETF) |

## Correr

```bash
npm install
npx expo start          # abre no telemóvel com a app Expo Go, ou carrega em "w" para web
npm test                # testes da lógica de cálculo (vitest)
npm run typecheck
npm run build:web       # exporta a versão web para dist/
```

## Onde está a lógica

- `src/lib/credit.ts`: prestação (método francês), TAEG por bisseção, IMT 2026 (HPP, Continente) com isenção jovem, Imposto do Selo, taxa de esforço.
- `src/lib/savings.ts`: projeção com custos e impostos (28% anual, 28% na venda, PPR 8% após 8 anos, simplificado).
- `src/lib/budget.ts`: categorização por palavras-chave e leitura de CSV em formato português.
- `src/lib/health.ts`: pontuação de saúde financeira.
- `src/lib/plan.ts`: trajetória da poupança, plano de amortização anual, amortizar ou investir (com ponto de equilíbrio), metas.
- `src/lib/strategy.ts`: regras (médias 50/200, preço e média 200, RSI), sinais e teste com o histórico. Sinal no fecho, operação na abertura seguinte, com custos, dividendos e imposto.
- `src/lib/tax.ts`: imposto sobre mais-valias (28%, redução por tempo de detenção, cripto isenta a partir de 365 dias). Rever todos os anos.
- `src/lib/portfolio.ts`: posições, valor em euros com o câmbio de cada dia, imposto estimado e evolução comparada com o VWCE. A app não envia ordens.
- `src/lib/order.ts`: simulador de ordens (custos, ponto de equilíbrio, cenários com o histórico). `src/lib/ticket.ts`: ticket de cada operação, sempre marcado como simulação ou registo pessoal.
- `src/lib/backup.ts`: cópia de segurança em JSON, validada ao repor. A chave da IA não entra.
- `src/components/charts.tsx`: gráficos em react-native-svg (linhas e barras empilhadas).
- `src/state/store.tsx`: estado e dados de exemplo (Euribor 12 meses de 3,298%, dezembro de 2026).

## Valores a atualizar todos os anos

- Escalões de IMT e limites da isenção jovem (`IMT_BRACKETS_2026`, `YOUTH_FULL_EXEMPTION`, `YOUTH_PARTIAL_LIMIT`), com o Orçamento do Estado.
- Euribor de referência (`EURIBOR_12M`).

Os cálculos são informativos e não substituem a FINE do banco.

## Instalar no iPhone como app (web app)

Cada push para `main` publica a versão web no GitHub Pages (`.github/workflows/pages.yml`), em `https://<utilizador>.github.io/rumo-app/`.
No iPhone: abrir esse endereço no Safari, Partilhar, "Adicionar ao ecrã principal". Abre em ecrã inteiro com o ícone do Rumo. Os dados ficam guardados no próprio telemóvel.

Para testar localmente com o mesmo caminho: `BASE_URL=/rumo-app npm run build:web`.

## Versão web publicada (página do Claude)

A app corre também como página. Para gerar os ficheiros:

```bash
npm run build:web
cp dist/_expo/static/js/web/entry-*.js web-artifact/app.js
```

`web-artifact/index.html` carrega `app.js` a partir da pasta onde a página está e começa a navegação em `/`. O `asyncRoutes` está desligado no `app.json` para tudo ficar num só ficheiro. Na página, os dados ficam guardados no browser (localStorage) desse dispositivo.
