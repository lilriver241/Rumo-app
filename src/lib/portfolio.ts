// Registo das operações que a pessoa fez na corretora (ou em modo simulado).
import { GAINS_TAX, taxableShare } from './tax';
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
  /** De onde vêm os custos, quando a operação saiu do simulador (na moeda do ativo). */
  costs?: { commission: number; fxFee: number; spread: number };
}

export const newOperationId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7).padEnd(5, '0')}`;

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

// ---- Tudo em euros, com o câmbio de cada dia ----

/** [momento, valor] por ordem de data. */
export type Serie = [time: number, value: number][];

export const daySec = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000;

/** Último valor conhecido até ao fim desse dia. */
export function valueAt(s: Serie, dayStart: number): number | null {
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (s[m][0] < dayStart + 86400) lo = m + 1;
    else hi = m;
  }
  return lo ? s[lo - 1][1] : null;
}

/** Quantos euros vale uma unidade da moeda nesse dia. Null se não houver câmbio. */
export function eurRate(currency: string, dayStart: number, usdPerEur: Serie): number | null {
  if (currency === 'EUR') return 1;
  if (currency !== 'USD') return null;
  const r = valueAt(usdPerEur, dayStart) ?? usdPerEur[0]?.[1];
  return r ? 1 / r : null;
}

export interface EurReport {
  value: number;
  /** Dinheiro que entrou menos o que saiu. */
  netInvested: number;
  gain: number;
  /** Imposto estimado se vendesse tudo hoje, além do que já deve este ano. */
  taxIfSold: number;
  /** Saldo de mais-valias das vendas do ano (as compras mais antigas saem primeiro). */
  yearGain: number;
  yearTax: number;
  /** Ativos sem cotação ou câmbio, que ficam fora das contas. */
  missing: string[];
}

export function eurReport(all: Operation[], prices: Record<string, number>, kinds: Record<string, string>, fx: Serie, today: string): EurReport {
  const now = daySec(today);
  const year = today.slice(0, 4);
  const missing = [...new Set(all.filter((o) => prices[o.symbol] == null || eurRate(o.currency, now, fx) == null).map((o) => o.symbol))];
  const ops = byDate(all).filter((o) => !missing.includes(o.symbol));
  const lots = new Map<string, { qty: number; unit: number; day: number; currency: string }[]>();
  let netInvested = 0;
  let yearGain = 0;
  let yearTaxable = 0;
  for (const o of ops) {
    const day = daySec(o.date);
    const rate = eurRate(o.currency, day, fx)!;
    const l = lots.get(o.symbol) ?? [];
    lots.set(o.symbol, l);
    if (o.side === 'compra') {
      const cost = (o.quantity * o.price + o.fees) * rate;
      netInvested += cost;
      l.push({ qty: o.quantity, unit: cost / o.quantity, day, currency: o.currency });
      continue;
    }
    const proceeds = (o.quantity * o.price - o.fees) * rate;
    netInvested -= proceeds;
    let left = o.quantity;
    while (left > EPS && l.length) {
      const q = Math.min(left, l[0].qty);
      const gain = (proceeds / o.quantity - l[0].unit) * q;
      if (o.date.startsWith(year)) {
        yearGain += gain;
        yearTaxable += gain * taxableShare(kinds[o.symbol] ?? '', l[0].day, day);
      }
      l[0].qty -= q;
      left -= q;
      if (l[0].qty < EPS) l.shift();
    }
  }
  let value = 0;
  let openTaxable = 0;
  for (const [symbol, l] of lots)
    for (const x of l) {
      const v = x.qty * prices[symbol] * eurRate(x.currency, now, fx)!;
      value += v;
      openTaxable += (v - x.qty * x.unit) * taxableShare(kinds[symbol] ?? '', x.day, now);
    }
  const yearTax = Math.max(0, yearTaxable) * GAINS_TAX;
  return { value, netInvested, gain: value - netInvested, yearGain, yearTax, taxIfSold: Math.max(0, yearTaxable + openTaxable) * GAINS_TAX - yearTax, missing };
}

export interface HistoryPoint {
  day: number;
  value: number;
  invested: number;
  /** Quanto valeria o mesmo dinheiro, nas mesmas datas, no ativo de comparação. */
  benchmark: number;
}

/** Valor da carteira dia a dia, desde a primeira operação. */
export function history(all: Operation[], closes: Record<string, Serie>, benchmark: Serie, fx: Serie, today: string): HistoryPoint[] {
  const ops = byDate(all).filter((o) => closes[o.symbol]?.length && eurRate(o.currency, daySec(o.date), fx) != null);
  if (!ops.length || !benchmark.length) return [];
  const qty = new Map<string, { q: number; currency: string }>();
  const out: HistoryPoint[] = [];
  let k = 0;
  let invested = 0;
  let units = 0;
  for (let day = daySec(ops[0].date); day <= daySec(today); day += 86400) {
    const bench = valueAt(benchmark, day) ?? benchmark[0][1];
    for (; k < ops.length && daySec(ops[k].date) <= day; k++) {
      const o = ops[k];
      const sign = o.side === 'compra' ? 1 : -1;
      const flow = (sign * o.quantity * o.price + o.fees) * eurRate(o.currency, day, fx)!;
      invested += flow;
      units += flow / bench;
      qty.set(o.symbol, { q: (qty.get(o.symbol)?.q ?? 0) + sign * o.quantity, currency: o.currency });
    }
    let value = 0;
    for (const [symbol, p] of qty) value += p.q * (valueAt(closes[symbol], day) ?? closes[symbol][0][1]) * eurRate(p.currency, day, fx)!;
    out.push({ day, value, invested, benchmark: units * bench });
  }
  return out;
}

/** Saldo que sobra na conta simulada, em euros. */
export function simBalance(start: number, all: Operation[], fx: Serie): number {
  return all.reduce((b, o) => b - ((o.side === 'compra' ? 1 : -1) * o.quantity * o.price + o.fees) * (eurRate(o.currency, daySec(o.date), fx) ?? 0), start);
}

export interface PeriodGain {
  gain: number;
  /** Face ao que lá estava no início do período mais o que entrou entretanto. Null se não houver base. */
  pct: number | null;
}

/** Ganho entre o primeiro e o último ponto, sem contar o dinheiro que entrou ou saiu. `idle`: dinheiro parado na conta no início. */
export function periodGain(points: HistoryPoint[], idle = 0): PeriodGain {
  const a = points[0];
  const b = points[points.length - 1];
  if (!a || !b) return { gain: 0, pct: null };
  const gain = b.value - b.invested - (a.value - a.invested);
  const base = idle > 0 ? idle + a.value : a.value + Math.max(0, b.invested - a.invested);
  return { gain, pct: base > 0 ? (gain / base) * 100 : null };
}
