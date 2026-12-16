// Regras de entrada/saída e teste com o histórico. Só usa o passado: o sinal sai no fecho
// de um dia e a operação simulada faz-se na abertura do dia seguinte.
import { AssetData, Candle, maxDrawdown, rsi, sma } from './market';
import { DIVIDEND_TAX, TaxYear } from './tax';

export const RULES = [
  {
    id: 'cruzamento',
    label: 'Tendência lenta',
    short: 'Compra quando sobe, vende quando desce',
    about: 'Compra quando o preço anda a subir há meses e vende quando passa meses a descer. Mexe pouco. (Média de 50 dias acima da de 200.)',
  },
  {
    id: 'mm200',
    label: 'Tendência rápida',
    short: 'Compra quando sobe, vende quando desce',
    about: 'Compra quando o preço passa acima da sua média dos últimos 10 meses e vende quando desce abaixo. Mexe mais vezes e paga mais custos. (Média de 200 dias.)',
  },
  {
    id: 'rsi',
    label: 'Comprar nas quedas',
    short: 'Compra quando cai muito',
    about: 'Compra depois de uma queda forte e vende depois de uma subida forte. (RSI abaixo de 30 e acima de 70.)',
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
export function closedCandles({ candles, updatedAt, symbol, kind, lastClosed }: Pick<AssetData, 'candles' | 'updatedAt' | 'symbol' | 'kind' | 'lastClosed'>): Candle[] {
  if (lastClosed != null) return lastClosed ? candles : candles.slice(0, -1);
  // ficheiros antigos, sem essa indicação: hora de fecho aproximada
  const last = candles[candles.length - 1];
  const at = Date.parse(updatedAt);
  if (!last || !Number.isFinite(at) || utcDay(last[0]) !== utcDay(at / 1000)) return candles;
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

export type Perf = {
  /** Resultado no fim, já vendido e com o imposto pago. */
  netPct: number;
  cagrPct: number;
  maxDrawdownPct: number;
  /** Imposto sobre mais-valias, por cada unidade investida. */
  tax: number;
};
export type Backtest = {
  from: number;
  to: number;
  rule: Perf;
  hold: Perf;
  /** Evolução de 1 unidade investida (antes do imposto da venda final). */
  ruleCurve: number[];
  holdCurve: number[];
  times: number[];
  trades: number;
  wins: number;
  timeInPct: number;
  dividends: number;
  /** Resultado em cada metade do período, para ver se a regra se aguenta. */
  halves: { rule: number; hold: number }[];
};

export type TestOptions = { costPct: number; kind: string; dividends?: [number, number][]; taxes?: boolean };

/** Uma carteira de um só ativo, com custos, dividendos reinvestidos e imposto. */
class Account {
  cash = 1;
  units = 0;
  private basis = 0;
  private since = 0;
  private tax: TaxYear;
  constructor(
    private keep: number,
    kind: string,
    private taxes: boolean,
  ) {
    this.tax = new TaxYear(kind);
  }
  get taxPaid() {
    return this.tax.total;
  }
  buy(price: number, time: number) {
    this.units = (this.cash * this.keep) / price;
    this.basis = this.cash;
    this.cash = 0;
    this.since = time;
  }
  /** Devolve o ganho antes de imposto. */
  sell(price: number, time: number): number {
    const proceeds = this.units * price * this.keep;
    const gain = proceeds - this.basis;
    this.cash = proceeds - (this.taxes ? this.tax.sell(gain, this.since, time) : 0);
    this.units = 0;
    return gain;
  }
  dividend(perUnit: number, price: number) {
    const net = this.units * perUnit * (this.taxes ? 1 - DIVIDEND_TAX : 1);
    this.units += net / price;
    this.basis += net;
  }
  value(price: number) {
    return this.cash + this.units * price;
  }
}

/**
 * Compara seguir a regra com comprar no início e não mexer.
 * `costPct`: custo de cada compra ou venda (comissão + diferença de preço). Fora do mercado, o dinheiro não rende.
 */
export function backtest(candles: Candle[], rule: RuleId, { costPct, kind, dividends = [], taxes = true }: TestOptions): Backtest | null {
  const st = ruleState(candles, rule);
  const s = st.findIndex((v) => v != null);
  if (s < 0 || candles.length - s < 60) return null;
  const keep = 1 - Math.max(0, Math.min(costPct, 99)) / 100;
  const divs = new Map(dividends.map(([t, a]) => [utcDay(t), a]));
  const r = new Account(keep, kind, taxes);
  const h = new Account(keep, kind, taxes);
  let trades = 0;
  let wins = 0;
  let daysIn = 0;
  let paid = 0;
  const ruleCurve: number[] = [1];
  const holdCurve: number[] = [1];
  const times: number[] = [candles[s][0]];
  for (let i = s + 1; i < candles.length; i++) {
    const [time, open] = candles[i];
    const close = candles[i][4];
    // quem já tinha o ativo na véspera recebe o dividendo
    const d = divs.get(utcDay(time));
    if (d) {
      if (h.units) h.dividend(d, open);
      if (r.units) r.dividend(d, open);
      paid++;
    }
    if (i === s + 1) h.buy(open, time);
    const want = st[i - 1] === true;
    if (want && r.units === 0) r.buy(open, time);
    else if (!want && r.units > 0) {
      trades++;
      if (r.sell(open, time) > 0) wins++;
    }
    if (r.units > 0) daysIn++;
    ruleCurve.push(r.value(close));
    holdCurve.push(h.value(close));
    times.push(time);
  }
  const n = ruleCurve.length;
  const years = (times[n - 1] - times[0]) / (365.25 * 86400);
  const end = candles[candles.length - 1];
  const perf = (a: Account, curve: number[]): Perf => {
    if (a.units > 0) a.sell(end[4], end[0]);
    return { netPct: (a.cash - 1) * 100, cagrPct: (Math.max(a.cash, 0) ** (1 / years) - 1) * 100, maxDrawdownPct: maxDrawdown(curve), tax: a.taxPaid };
  };
  const mid = Math.floor(n / 2);
  const part = (c: number[], a: number, b: number) => (c[b] / c[a] - 1) * 100;
  return {
    from: times[0],
    to: times[n - 1],
    rule: perf(r, ruleCurve),
    hold: perf(h, holdCurve),
    ruleCurve,
    holdCurve,
    times,
    trades,
    wins,
    timeInPct: (daysIn / (n - 1)) * 100,
    dividends: paid,
    halves: [
      { rule: part(ruleCurve, 0, mid), hold: part(holdCurve, 0, mid) },
      { rule: part(ruleCurve, mid, n - 1), hold: part(holdCurve, mid, n - 1) },
    ],
  };
}

export const signalKey = (symbol: string, rule: RuleId, time: number) => `${symbol}|${rule}|${new Date(time * 1000).toISOString().slice(0, 10)}`;
