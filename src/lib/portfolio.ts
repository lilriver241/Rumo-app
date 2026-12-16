// Registo das operações que a pessoa fez na corretora (ou em modo simulado).
export type OperationMode = 'real' | 'simulada';

export interface Operation {
  id: string;
  date: string; // AAAA-MM-DD
  symbol: string;
  name: string;
  currency: string;
  side: 'compra' | 'venda';
  quantity: number;
  price: number;
  fees: number;
  mode: OperationMode;
}

export interface Position {
  symbol: string;
  name: string;
  currency: string;
  quantity: number;
  /** Custo do que ainda tem, com comissões, a preço médio. */
  cost: number;
  avgPrice: number;
  /** Ganho ou perda já fechado nas vendas, depois de comissões. */
  realized: number;
}

const EPS = 1e-9;

/** Por data; no mesmo dia, mantém a ordem de registo. */
const byDate = (ops: Operation[]) =>
  ops
    .map((o, i) => ({ o, i }))
    .sort((a, b) => a.o.date.localeCompare(b.o.date) || a.i - b.i)
    .map((x) => x.o);

/** Posições a preço médio. Devolve erro se alguma venda for maior do que o que havia nessa data. */
export function positions(ops: Operation[]): { list: Position[]; error: string | null } {
  const map = new Map<string, Position>();
  let error: string | null = null;
  for (const o of byDate(ops)) {
    const p = map.get(o.symbol) ?? { symbol: o.symbol, name: o.name, currency: o.currency, quantity: 0, cost: 0, avgPrice: 0, realized: 0 };
    if (o.side === 'compra') {
      p.quantity += o.quantity;
      p.cost += o.quantity * o.price + o.fees;
    } else {
      if (o.quantity > p.quantity + EPS) {
        error ??= `Em ${o.date.split('-').reverse().join('/')} só tinhas ${String(+p.quantity.toFixed(8)).replace('.', ',')} de ${o.name}.`;
        continue;
      }
      const out = p.cost * (o.quantity / p.quantity);
      p.realized += o.quantity * o.price - o.fees - out;
      p.quantity -= o.quantity;
      p.cost -= out;
      if (p.quantity < EPS) {
        p.quantity = 0;
        p.cost = 0;
      }
    }
    p.avgPrice = p.quantity ? p.cost / p.quantity : 0;
    map.set(o.symbol, p);
  }
  return { list: [...map.values()], error };
}

export interface CurrencyTotal {
  currency: string;
  value: number;
  cost: number;
  gain: number;
  realized: number;
  /** Posições abertas sem cotação, fora do valor e do ganho. */
  missing: number;
}

/** Totais por moeda: não se somam euros com dólares. */
export function totals(list: Position[], prices: Record<string, number>): CurrencyTotal[] {
  const map = new Map<string, CurrencyTotal>();
  for (const p of list) {
    const t = map.get(p.currency) ?? { currency: p.currency, value: 0, cost: 0, gain: 0, realized: 0, missing: 0 };
    const price = prices[p.symbol];
    t.realized += p.realized;
    if (p.quantity > 0) {
      if (price == null) t.missing++;
      else {
        t.value += p.quantity * price;
        t.cost += p.cost;
        t.gain = t.value - t.cost;
      }
    }
    map.set(p.currency, t);
  }
  return [...map.values()];
}
