# Rumo

App pessoal de finanças para Portugal: orçamento do mês, simulador de crédito habitação e comparador de poupança, ligados pelo objetivo de comprar casa.

Feita com Expo (SDK 58), React Native e TypeScript, com Expo Router. Corre em iOS, Android e web. Nesta fase é só para uso pessoal: os dados ficam no dispositivo (AsyncStorage), sem servidor nem contas.

## Ecrãs

| Separador | O que faz |
| --- | --- |
| Início | Pontuação de saúde financeira, progresso da entrada da casa, indicadores e próximos passos |
| Orçamento | Rendimento, gasto por categoria face ao orçamento, importação de extrato CSV (`data;descrição;valor`) |
| Casa | Prestação, cenários de Euribor ±1 p.p., TAN, TAEG, MTIC, taxa de esforço, IMT e Imposto do Selo, dinheiro necessário e plano de poupança |
| Poupar | Valor líquido final de depósito, Certificados de Aforro, PPR e ETF, com hipóteses editáveis |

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
- `src/state/store.tsx`: estado e dados de exemplo (Euribor 12 meses de 3,298%, dezembro de 2026).

## Valores a atualizar todos os anos

- Escalões de IMT e limites da isenção jovem (`IMT_BRACKETS_2026`, `YOUTH_FULL_EXEMPTION`, `YOUTH_PARTIAL_LIMIT`), com o Orçamento do Estado.
- Euribor de referência (`EURIBOR_12M`).

Os cálculos são informativos e não substituem a FINE do banco.
