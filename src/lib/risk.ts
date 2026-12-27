// Covariância, correlação e beta: como os ativos se mexem juntos e quanto isso baixa o risco da carteira.
// Usa retornos semanais em euros. Bolsas de Lisboa, Frankfurt e Nova Iorque fecham a horas diferentes e a
// cripto negoceia ao fim de semana: com retornos diários, isso fazia parecer que os ativos se mexem menos juntos do que é verdade.
import type { Candle } from './market';
import { eurRate, Serie } from './portfolio';

const WEEKS_PER_YEAR = 52;
const week = (time: number) => Math.floor((time / 86400 + 3) / 7); // semanas a começar à segunda

/** Fechos em euros, com o câmbio de cada dia. Os dias sem câmbio ficam de fora. */
export function eurCloses(candles: Candle[], currency: string, usdPerEur: Serie): Serie {
  const out: Serie = [];
  for (const c of candles) {
    const r = eurRate(currency, c[0] - (c[0] % 86400), usdPerEur);
    if (r != null) out.push([c[0], c[4] * r]);
  }
  return out;
}

/** Último valor de cada semana. */
function weekly(s: Serie, since: number): Map<number, number> {
  const m = new Map<number, number>();
  for (const [t, v] of s) if (t >= since && v > 0) m.set(week(t), v);
  return m;
}

/** Retornos semanais nas semanas em que todas as séries têm preço. Uma linha por série. */
export function alignedReturns(series: Serie[], since: number): number[][] {
  const w = series.map((s) => weekly(s, since));
  if (!w.length) return [];
  const common = [...w[0].keys()].filter((k) => w.every((m) => m.has(k))).sort((a, b) => a - b);
  return w.map((m) => common.slice(1).map((k, i) => m.get(k)! / m.get(common[i])! - 1));
}

const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

/** Cov(A, B) = média de (rA − média A) × (rB − média B). */
export function covariance(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 2) return NaN;
  const ma = mean(a);
  const mb = mean(b);
  return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / a.length;
}

export const variance = (a: number[]) => covariance(a, a);

/** Entre −1 e +1: a covariância sem o efeito de cada ativo oscilar mais ou menos. */
export function correlation(a: number[], b: number[]): number {
  const d = Math.sqrt(variance(a) * variance(b));
  return d > 0 ? covariance(a, b) / d : NaN;
}

/** β = Cov(ativo, mercado) / Var(mercado). 1,4 quer dizer que costuma mexer 1,4% quando o mercado mexe 1%. */
export function beta(asset: number[], market: number[]): number {
  const v = variance(market);
  return v > 0 ? covariance(asset, market) / v : NaN;
}

/** Volatilidade anual da carteira: raiz de Σ wᵢ wⱼ Cov(i, j), em %. */
export function portfolioVolatility(weights: number[], returns: number[][]): number {
  let v = 0;
  for (let i = 0; i < weights.length; i++) for (let j = 0; j < weights.length; j++) v += weights[i] * weights[j] * covariance(returns[i], returns[j]);
  return Math.sqrt(Math.max(0, v) * WEEKS_PER_YEAR) * 100;
}

export const annualVol = (r: number[]) => Math.sqrt(variance(r) * WEEKS_PER_YEAR) * 100;

export interface Pair {
  a: string;
  b: string;
  correlation: number;
}

export interface PortfolioRisk {
  /** Quanto a carteira costuma oscilar num ano, em %. */
  volatility: number;
  /** O mesmo, se os ativos se mexessem sempre juntos (correlação +1): a média pesada das volatilidades. */
  undiversified: number;
  /** Face ao mercado de comparação. Null se não houver dados suficientes. */
  beta: number | null;
  /** Pares de ativos, dos que mais se mexem juntos para os que menos. */
  pairs: Pair[];
  /** Volatilidade anual de cada ativo, em %. */
  each: Record<string, number>;
  weeks: number;
}

/** Mínimo de semanas em comum para os números valerem alguma coisa. */
export const MIN_WEEKS = 26;

/**
 * Risco da carteira com os pesos de hoje e o histórico em euros.
 * `weights`: valor de cada posição (não precisa de somar 1). `market`: série do ativo de comparação.
 */
export function portfolioRisk(series: Record<string, Serie>, weights: Record<string, number>, market: Serie | null, since: number): PortfolioRisk | null {
  const symbols = Object.keys(weights).filter((s) => weights[s] > 0 && series[s]?.length);
  const total = symbols.reduce((a, s) => a + weights[s], 0);
  if (!symbols.length || total <= 0) return null;
  const w = symbols.map((s) => weights[s] / total);
  const withMarket = market?.length ? [...symbols.map((s) => series[s]), market] : symbols.map((s) => series[s]);
  let r = alignedReturns(withMarket, since);
  let weeks = r[0]?.length ?? 0;
  // sem semanas suficientes em comum com o mercado, faz as contas só com os ativos
  if (weeks < MIN_WEEKS && market?.length) {
    r = alignedReturns(symbols.map((s) => series[s]), since);
    weeks = r[0]?.length ?? 0;
    market = null;
  }
  if (weeks < MIN_WEEKS) return null;
  const rets = r.slice(0, symbols.length);
  const port = rets[0].map((_, k) => w.reduce((s, wi, i) => s + wi * rets[i][k], 0));
  const each = Object.fromEntries(symbols.map((s, i) => [s, annualVol(rets[i])]));
  const pairs: Pair[] = [];
  for (let i = 0; i < symbols.length; i++) for (let j = i + 1; j < symbols.length; j++) pairs.push({ a: symbols[i], b: symbols[j], correlation: correlation(rets[i], rets[j]) });
  pairs.sort((x, y) => y.correlation - x.correlation);
  const b = market ? beta(port, r[symbols.length]) : NaN;
  return {
    volatility: portfolioVolatility(w, rets),
    undiversified: symbols.reduce((s, sym, i) => s + w[i] * each[sym], 0),
    beta: Number.isFinite(b) ? b : null,
    pairs: pairs.filter((p) => Number.isFinite(p.correlation)),
    each,
    weeks,
  };
}

/** Beta e correlação de um só ativo face ao mercado. */
export function versusMarket(asset: Serie, market: Serie, since: number): { beta: number; correlation: number; weeks: number } | null {
  const [a, m] = alignedReturns([asset, market], since);
  if (!a || a.length < MIN_WEEKS) return null;
  return { beta: beta(a, m), correlation: correlation(a, m), weeks: a.length };
}

/** Em palavras simples. */
export function correlationWord(c: number): string {
  return c >= 0.8 ? 'quase sempre juntos' : c >= 0.5 ? 'muitas vezes juntos' : c >= 0.2 ? 'um pouco juntos' : c > -0.2 ? 'cada um para seu lado' : 'em sentidos opostos';
}
