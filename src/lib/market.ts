import { aboutAsset, easyName } from './about';
// Indicadores técnicos e estatísticas de um ativo a partir de velas diárias.
export type Candle = [time: number, open: number, high: number, low: number, close: number, volume: number];

export type AssetSummary = {
  symbol: string;
  name: string;
  kind: string;
  currency: string;
  file: string;
  last: number;
  prevClose: number;
  time: number;
  spark: number[];
  updatedAt: string;
};

export type AssetData = { symbol: string; name: string; kind: string; currency: string; exchange?: string; candles: Candle[]; updatedAt: string; /** Dividendos por unidade, na data em que o preço os desconta. */ dividends?: [time: number, amount: number][]; /** A última vela já é de uma sessão terminada. */ lastClosed?: boolean };

export const RANGES = ['1S', '1M', '6M', '1A', '5A'] as const;
export type Range = (typeof RANGES)[number];
const RANGE_DAYS: Record<Range, number> = { '1S': 7, '1M': 31, '6M': 183, '1A': 366, '5A': 1830 };

export function sliceRange(candles: Candle[], range: Range): Candle[] {
  if (!candles.length) return [];
  const end = candles[candles.length - 1][0];
  const start = end - RANGE_DAYS[range] * 86400;
  return candles.filter((c) => c[0] >= start);
}

/** Agrupa velas diárias em semanais (para gráficos longos e para a IA). */
export function toWeekly(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  let cur: Candle | null = null;
  let week = -1;
  for (const c of candles) {
    const w = Math.floor((c[0] / 86400 + 3) / 7); // semanas a começar à segunda
    if (w !== week || !cur) {
      if (cur) out.push(cur);
      cur = [c[0], c[1], c[2], c[3], c[4], c[5]];
      week = w;
    } else {
      cur[2] = Math.max(cur[2], c[2]);
      cur[3] = Math.min(cur[3], c[3]);
      cur[4] = c[4];
      cur[5] += c[5];
    }
  }
  if (cur) out.push(cur);
  return out;
}

export function sma(values: number[], n: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  values.forEach((v, i) => {
    sum += v;
    if (i >= n) sum -= values[i - n];
    out.push(i >= n - 1 ? sum / n : null);
  });
  return out;
}

/** RSI de Wilder. */
export function rsi(closes: number[], n = 14): (number | null)[] {
  const out: (number | null)[] = closes.map(() => null);
  if (closes.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  const val = () => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
  out[n] = val();
  for (let i = n + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = val();
  }
  return out;
}

function changeSince(candles: Candle[], days: number): number | null {
  if (candles.length < 2) return null;
  const last = candles[candles.length - 1];
  const target = last[0] - days * 86400;
  let base: Candle | undefined;
  for (const c of candles) {
    if (c[0] <= target) base = c;
    else break;
  }
  if (!base) return null;
  return (last[4] / base[4] - 1) * 100;
}

export function maxDrawdown(closes: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    worst = Math.min(worst, c / peak - 1);
  }
  return worst * 100;
}

export function annualVolatility(closes: number[]): number {
  if (closes.length < 3) return 0;
  const r: number[] = [];
  for (let i = 1; i < closes.length; i++) r.push(Math.log(closes[i] / closes[i - 1]));
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const v = r.reduce((a, b) => a + (b - mean) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v) * Math.sqrt(252) * 100;
}

export type AssetStats = {
  last: number;
  change1d: number | null;
  change1m: number | null;
  change1y: number | null;
  change5y: number | null;
  cagr: number | null;
  volatility1y: number;
  maxDrawdown5y: number;
  high52: number;
  low52: number;
  fromHigh52: number;
  rsi14: number | null;
  sma50: number | null;
  sma200: number | null;
  trend: 'subida' | 'descida' | 'lateral' | 'sem dados';
};

export function assetStats(candles: Candle[]): AssetStats {
  const closes = candles.map((c) => c[4]);
  const last = closes[closes.length - 1] ?? 0;
  const year = sliceRange(candles, '1A');
  const yCloses = year.map((c) => c[4]);
  const high52 = Math.max(...year.map((c) => c[2]));
  const low52 = Math.min(...year.map((c) => c[3]));
  const s50 = sma(closes, 50).at(-1) ?? null;
  const s200 = sma(closes, 200).at(-1) ?? null;
  const years = candles.length > 1 ? (candles[candles.length - 1][0] - candles[0][0]) / (365.25 * 86400) : 0;
  const cagr = years >= 1 ? ((last / closes[0]) ** (1 / years) - 1) * 100 : null;
  let trend: AssetStats['trend'] = 'sem dados';
  if (s50 != null && s200 != null) {
    const gap = (s50 / s200 - 1) * 100;
    trend = gap > 2 && last > s50 ? 'subida' : gap < -2 && last < s50 ? 'descida' : 'lateral';
  }
  return {
    last,
    change1d: closes.length > 1 ? (last / closes[closes.length - 2] - 1) * 100 : null,
    change1m: changeSince(candles, 30),
    change1y: changeSince(candles, 365),
    change5y: changeSince(candles, 5 * 365 - 10),
    cagr,
    volatility1y: annualVolatility(yCloses),
    maxDrawdown5y: maxDrawdown(closes),
    high52,
    low52,
    fromHigh52: (last / high52 - 1) * 100,
    rsi14: rsi(closes).at(-1) ?? null,
    sma50: s50,
    sma200: s200,
    trend,
  };
}

/** Texto compacto com os números do ativo, para dar à IA. */
export function describeForAI(asset: Pick<AssetData, 'symbol' | 'name' | 'kind' | 'currency'>, candles: Candle[]): string {
  const s = assetStats(candles);
  const f = (v: number | null, d = 1) => (v == null ? 'n/d' : v.toFixed(d));
  const weekly = toWeekly(sliceRange(candles, '1A')).map((c) => `${new Date(c[0] * 1000).toISOString().slice(0, 10)} ${c[4].toFixed(2)}`);
  const monthly = toWeekly(candles)
    .filter((_, i, a) => i % 4 === 0 || i === a.length - 1)
    .map((c) => `${new Date(c[0] * 1000).toISOString().slice(0, 7)} ${c[4].toFixed(2)}`);
  return [
    `Ativo: ${asset.name} (${asset.symbol}), tipo ${asset.kind}, moeda ${asset.currency}.`,
    `Último fecho: ${f(s.last, 2)} em ${new Date(candles[candles.length - 1][0] * 1000).toISOString().slice(0, 10)}.`,
    `Variação: 1 dia ${f(s.change1d)}%, 1 mês ${f(s.change1m)}%, 1 ano ${f(s.change1y)}%, 5 anos ${f(s.change5y)}%. Crescimento anual composto ${f(s.cagr)}%.`,
    `Volatilidade anualizada (1 ano): ${f(s.volatility1y)}%. Maior queda desde um máximo (5 anos): ${f(s.maxDrawdown5y)}%.`,
    `Máximo 52 semanas ${f(s.high52, 2)}, mínimo ${f(s.low52, 2)}; está ${f(s.fromHigh52)}% abaixo do máximo.`,
    `RSI(14) ${f(s.rsi14, 0)}. Média móvel 50 dias ${f(s.sma50, 2)}, 200 dias ${f(s.sma200, 2)}. Tendência: ${s.trend}.`,
    `Fechos semanais do último ano: ${weekly.join('; ')}.`,
    `Fechos mensais aproximados dos últimos 5 anos: ${monthly.join('; ')}.`,
  ].join('\n');
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Pesquisa sem acentos: primeiro os que começam pelo texto, depois os que o contêm. */
export function searchAssets<T extends Pick<AssetSummary, 'symbol' | 'name'>>(list: T[], query: string): T[] {
  const q = plain(query.trim());
  if (!q) return list;
  const rank = (a: T) => {
    const n = plain(a.name);
    const s = plain(a.symbol).replace('^', '');
    const what = plain(`${aboutAsset(a.symbol)} ${easyName(a.symbol, '')}`);
    return n.startsWith(q) || s.startsWith(q) ? 0 : n.split(/[\s(]+/).some((w) => w.startsWith(q)) ? 1 : n.includes(q) || s.includes(q) || what.split(/[\s(]+/).some((w) => w.startsWith(q)) ? 2 : 3;
  };
  return list.map((a) => ({ a, r: rank(a) })).filter((x) => x.r < 3).sort((x, y) => x.r - y.r).map((x) => x.a);
}
