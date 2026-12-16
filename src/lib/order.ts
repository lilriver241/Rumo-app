// Simulação de uma ordem: quanto se compra, quanto custa e o que já aconteceu ao ativo no passado.
import { Candle } from './market';

/** Custos da corretora, editáveis. São hipóteses: cada corretora cobra de forma diferente. */
export interface OrderCosts {
  /** Comissão fixa por ordem, em euros. */
  commission: number;
  /** Comissão em percentagem do valor. */
  commissionPct: number;
  /** Custo de trocar euros por outra moeda (%). */
  fxPct: number;
  /** Diferença entre o preço mostrado e o preço a que se compra ou vende (%). */
  spreadPct: number;
}
export const DEFAULT_COSTS: OrderCosts = { commission: 1, commissionPct: 0, fxPct: 0.25, spreadPct: 0.05 };

/** Preçários consultados em dezembro de 2026. A diferença de preço é sempre uma hipótese. */
export const BROKERS: { id: string; label: string; costs: OrderCosts }[] = [
  { id: 'tr', label: 'Trade Republic', costs: { commission: 1, commissionPct: 0, fxPct: 0, spreadPct: 0.05 } },
  { id: 't212', label: 'Trading 212', costs: { commission: 0, commissionPct: 0, fxPct: 0.15, spreadPct: 0.05 } },
  { id: 'xtb', label: 'XTB', costs: { commission: 0, commissionPct: 0, fxPct: 0.5, spreadPct: 0.05 } },
];
export const brokerOf = (c: OrderCosts) => BROKERS.find((b) => (Object.keys(b.costs) as (keyof OrderCosts)[]).every((k) => b.costs[k] === c[k]))?.id ?? null;

export interface OrderInput {
  side: 'compra' | 'venda';
  /** Valor total em euros (custos incluídos) ou quantidade. Nas vendas usa-se a quantidade. */
  by: 'valor' | 'quantidade';
  amount: number;
  price: number;
  currency: string;
  /** Euros por unidade da moeda do ativo. */
  rate: number;
  /** Só unidades inteiras. */
  whole: boolean;
  costs: OrderCosts;
}

export interface OrderResult {
  quantity: number;
  /** Preço com a diferença de compra/venda. */
  execPrice: number;
  gross: number;
  commission: number;
  fxFee: number;
  /** O que a diferença de preço custou, já dentro do preço. */
  spreadCost: number;
  fees: number;
  /** Pago (compra) ou recebido (venda), na moeda do ativo e em euros. */
  total: number;
  totalEur: number;
  /** Subida de que o ativo precisa para vender sem perder, com os mesmos custos. */
  breakEvenPct: number;
}

const floorTo = (v: number, d: number) => Math.floor(v * 10 ** d + 1e-6) / 10 ** d;

/** Devolve null se a ordem não der para nenhuma unidade. */
export function simulateOrder(i: OrderInput): OrderResult | null {
  const { costs: c, rate, price } = i;
  if (!(i.amount > 0) || !(price > 0) || !(rate > 0)) return null;
  const buy = i.side === 'compra';
  const foreign = i.currency !== 'EUR';
  const spread = c.spreadPct / 100;
  const varPct = (c.commissionPct + (foreign ? c.fxPct : 0)) / 100;
  const fixed = c.commission / rate;
  const execPrice = price * (buy ? 1 + spread : 1 - spread);
  const wanted = i.by === 'quantidade' ? i.amount : (i.amount / rate - fixed) / (1 + varPct) / execPrice;
  const quantity = i.whole ? floorTo(wanted, 0) : floorTo(wanted, 6);
  if (!(quantity > 0)) return null;
  const gross = quantity * execPrice;
  const commission = fixed + (gross * c.commissionPct) / 100;
  const fxFee = foreign ? (gross * c.fxPct) / 100 : 0;
  const fees = commission + fxFee;
  const total = buy ? gross + fees : gross - fees;
  // preço mostrado a que a venda devolve exatamente o que se pagou
  const back = (total + fixed) / (quantity * (1 - spread) * (1 - varPct));
  return { quantity, execPrice, gross, commission, fxFee, spreadCost: quantity * Math.abs(execPrice - price), fees, total, totalEur: total * rate, breakEvenPct: buy ? (back / price - 1) * 100 : 0 };
}

export interface Scenarios {
  bad: number;
  mid: number;
  good: number;
  worst: number;
  /** Percentagem de períodos que acabaram a perder. */
  lossPct: number;
  from: number;
  windows: number;
}

/**
 * O que aconteceu a quem comprou em cada dia do histórico e esperou `days` dias.
 * Mau e bom: 1 em cada 10 períodos foi pior (ou melhor) do que isso.
 */
export function pastScenarios(candles: Candle[], days: number): Scenarios | null {
  const r: number[] = [];
  let j = 0;
  for (let i = 0; i < candles.length; i++) {
    while (j < candles.length && candles[j][0] < candles[i][0] + days * 86400) j++;
    if (j >= candles.length) break;
    r.push((candles[j][4] / candles[i][4] - 1) * 100);
  }
  if (r.length < 120) return null;
  const s = [...r].sort((a, b) => a - b);
  const q = (p: number) => s[Math.round(p * (s.length - 1))];
  return { bad: q(0.1), mid: q(0.5), good: q(0.9), worst: s[0], lossPct: (s.filter((v) => v < 0).length / s.length) * 100, from: candles[0][0], windows: s.length };
}
