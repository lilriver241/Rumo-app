// Regras de entrada/saída e teste com o histórico. Só usa o passado: o sinal sai no fecho
// de um dia e a operação simulada faz-se na abertura do dia seguinte.
import { Candle, maxDrawdown, rsi, sma } from './market';

export const RULES = [
  {
    id: 'cruzamento',
    label: 'Médias 50/200',
    about: 'Está dentro quando a média de 50 dias está acima da de 200. Muda poucas vezes.',
  },
  {
    id: 'mm200',
    label: 'Preço e média 200',
    about: 'Está dentro quando o fecho está acima da média de 200 dias. Reage mais depressa, mas engana-se mais vezes.',
  },
  {
    id: 'rsi',
    label: 'RSI 30/70',
    about: 'Entra quando o RSI desce abaixo de 30 (muito vendido) e sai quando passa de 70 (esticado).',
  },
] as const;
export type RuleId = (typeof RULES)[number]['id'];
export const ruleById = (id: RuleId) => RULES.find((r) => r.id === id) ?? RULES[0];

export type Side = 'entrada' | 'saida';
export type Signal = { index: number; time: number; side: Side; price: number };

/** Dias iniciais que servem só para calcular as médias. Igual para todas as regras, para se compararem no mesmo período. */
export const WARMUP = 199;

const utcDay = (sec: number) => Math.floor(sec / 86400);

/** Tira a vela do dia se o mercado ainda estava aberto quando as cotações foram recolhidas: um sinal a meio do dia pode desaparecer até ao fecho. */
export function closedCandles(candles: Candle[], updatedAt: string, symbol: string, kind: string): Candle[] {
  const last = candles[candles.length - 1];
  const at = Date.parse(updatedAt);
  if (!last || !Number.isFinite(at)) return candles;
  if (utcDay(last[0]) !== utcDay(at / 1000)) return candles;
  const closeHourUtc = kind === 'Cripto' ? 24 : /[.^]/.test(symbol) ? 17 : 21;
  return new Date(at).getUTCHours() >= closeHourUtc ? candles : candles.slice(0, -1);
}

/** Para cada dia, se a regra está dentro (true), fora (false) ou ainda sem dados (null). */
export function ruleState(candles: Candle[], rule: RuleId): (boolean | null)[] {
  const closes = candles.map((c) => c[4]);
  if (rule === 'rsi') {
    let inside = false;
    return rsi(closes).map((v, i) => {
      if (v == null) return null;
      if (!inside && v < 30) inside = true;
      else if (inside && v > 70) inside = false;
      return i < WARMUP ? null : inside;
    });
  }
  const s200 = sma(closes, 200);
  const s50 = sma(closes, 50);
  return closes.map((c, i) => {
    const slow = s200[i];
    if (slow == null) return null;
    return rule === 'mm200' ? c > slow : s50[i]! > slow;
  });
}

/** Momentos em que a regra mudou (o estado inicial não conta como sinal). */
export function signals(candles: Candle[], rule: RuleId): Signal[] {
  const st = ruleState(candles, rule);
  const out: Signal[] = [];
  for (let i = 1; i < st.length; i++) {
    if (st[i] == null || st[i - 1] == null || st[i] === st[i - 1]) continue;
    out.push({ index: i, time: candles[i][0], side: st[i] ? 'entrada' : 'saida', price: candles[i][4] });
  }
  return out;
}

export type Perf = { totalPct: number; cagrPct: number; maxDrawdownPct: number };
export type Backtest = {
  from: number;
  to: number;
  rule: Perf;
  hold: Perf;
  /** Evolução de 1 unidade investida. */
  ruleCurve: number[];
  holdCurve: number[];
  times: number[];
  trades: number;
  wins: number;
  timeInPct: number;
  /** Resultado em cada metade do período, para ver se a regra se aguenta. */
  halves: { rule: number; hold: number }[];
};

/**
 * Compara seguir a regra com comprar no início e não mexer.
 * `costPct`: custo de cada compra ou venda (comissão + diferença de preço). Fora do mercado, rende zero. Sem impostos nem dividendos.
 */
export function backtest(candles: Candle[], rule: RuleId, costPct: number): Backtest | null {
  const st = ruleState(candles, rule);
  const s = st.findIndex((v) => v != null);
  if (s < 0 || candles.length - s < 60) return null;
  const keep = 1 - Math.max(0, Math.min(costPct, 99)) / 100;

  let cash = 1;
  let units = 0;
  let entryValue = 0;
  let trades = 0;
  let wins = 0;
  let daysIn = 0;
  const holdUnits = keep / candles[s + 1][1];
  const ruleCurve: number[] = [1];
  const holdCurve: number[] = [1];
  const times: number[] = [candles[s][0]];
  for (let i = s + 1; i < candles.length; i++) {
    const open = candles[i][1];
    const want = st[i - 1] === true;
    if (want && units === 0) {
      entryValue = cash;
      units = (cash * keep) / open;
      cash = 0;
    } else if (!want && units > 0) {
      cash = units * open * keep;
      units = 0;
      trades++;
      if (cash > entryValue) wins++;
    }
    if (units > 0) daysIn++;
    ruleCurve.push(cash + units * candles[i][4]);
    holdCurve.push(holdUnits * candles[i][4]);
    times.push(candles[i][0]);
  }
  const n = ruleCurve.length;
  const years = (times[n - 1] - times[0]) / (365.25 * 86400);
  const perf = (curve: number[]): Perf => ({
    totalPct: (curve[n - 1] - 1) * 100,
    cagrPct: (curve[n - 1] ** (1 / years) - 1) * 100,
    maxDrawdownPct: maxDrawdown(curve),
  });
  const mid = Math.floor(n / 2);
  const part = (c: number[], a: number, b: number) => (c[b] / c[a] - 1) * 100;
  return {
    from: times[0],
    to: times[n - 1],
    rule: perf(ruleCurve),
    hold: perf(holdCurve),
    ruleCurve,
    holdCurve,
    times,
    trades,
    wins,
    timeInPct: (daysIn / (n - 1)) * 100,
    halves: [
      { rule: part(ruleCurve, 0, mid), hold: part(holdCurve, 0, mid) },
      { rule: part(ruleCurve, mid, n - 1), hold: part(holdCurve, mid, n - 1) },
    ],
  };
}

export const signalKey = (symbol: string, rule: RuleId, time: number) => `${symbol}|${rule}|${new Date(time * 1000).toISOString().slice(0, 10)}`;
