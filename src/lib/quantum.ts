// Otimizador de inspiração quântica para o bot quântico simulado.
// Escolher que ativos ter é um problema de sim/não por ativo. Escreve-se como um QUBO (o formato que os
// computadores quânticos de recozimento resolvem) e resolve-se aqui com recozimento simulado, no próprio telemóvel.
// Não usa nenhum computador quântico: é a mesma formulação, resolvida de forma clássica.
import { alignedReturns, covariance, MIN_WEEKS } from './risk';
import { Serie } from './portfolio';

const WEEKS_PER_YEAR = 52;
/** Quanto pesa o risco face ao ganho esperado. */
export const RISK_AVERSION = 3;
/** Semanas usadas para estimar ganho e risco. */
export const LOOKBACK_WEEKS = 52;

/** Gerador de números aleatórios com semente: o mesmo resultado sempre que a app abre. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * QUBO para escolher exatamente `k` ativos, cada um com peso 1/k:
 * minimizar −ganho + λ·variância + P·(Σx − k)².
 * `mu` e `cov` já anualizados. Devolve a matriz simétrica Q e a constante, para E(x) = xᵀQx + c.
 */
export function buildQubo(mu: number[], cov: number[][], k: number, lambda = RISK_AVERSION): { Q: number[][]; offset: number } {
  const n = mu.length;
  const scale = Math.max(1e-9, ...mu.map(Math.abs), ...cov.flatMap((r) => r.map(Math.abs)));
  const P = 10 * scale * (1 + lambda);
  const Q = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (lambda * cov[i][j]) / (k * k) + P - (i === j ? mu[i] / k + 2 * P * k : 0)),
  );
  return { Q, offset: P * k * k };
}

export const energy = (Q: number[][], x: number[], offset = 0) => {
  let e = offset;
  for (let i = 0; i < x.length; i++) if (x[i]) for (let j = 0; j < x.length; j++) if (x[j]) e += Q[i][j];
  return e;
};

/** Recozimento simulado: começa "quente" (aceita pioras) e arrefece até ficar numa boa solução. */
export function anneal(Q: number[][], { seed = 1, sweeps = 400, restarts = 8 } = {}): number[] {
  const n = Q.length;
  const rand = rng(seed);
  const span = Math.max(1e-9, ...Q.map((r, i) => Math.abs(Q[i][i]) + r.reduce((s, v, j) => (j === i ? s : s + 2 * Math.abs(v)), 0)));
  let best: number[] = new Array(n).fill(0);
  let bestE = energy(Q, best);
  for (let r = 0; r < restarts; r++) {
    const x: number[] = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    let e = energy(Q, x);
    for (let s = 0; s < sweeps; s++) {
      const temp = span * Math.pow(1e-4, s / (sweeps - 1));
      for (let i = 0; i < n; i++) {
        // variação de energia ao trocar o bit i
        let d = Q[i][i];
        for (let j = 0; j < n; j++) if (j !== i && x[j]) d += 2 * Q[i][j];
        const delta = x[i] ? -d : d;
        if (delta <= 0 || rand() < Math.exp(-delta / temp)) {
          x[i] = 1 - x[i];
          e += delta;
          if (e < bestE - 1e-12) {
            bestE = e;
            best = [...x];
          }
        }
      }
    }
  }
  return best;
}

export interface QuantumPick {
  /** Índices dos ativos escolhidos. */
  chosen: number[];
  /** Ganho e volatilidade anuais estimados da escolha, em %. */
  expectedPct: number;
  volPct: number;
  weeks: number;
}

/** Quantos ativos escolher: metade, arredondada para cima. */
export const pickSize = (n: number) => Math.max(1, Math.ceil(n / 2));

/**
 * Escolhe `k` ativos com fechos em euros anteriores a `before` (segundos). Null se não houver semanas suficientes.
 */
export function quantumPick(series: Serie[], before: number, k = pickSize(series.length)): QuantumPick | null {
  const n = series.length;
  if (!n) return null;
  const cut = series.map((s) => s.filter(([t]) => t < before));
  const since = before - (LOOKBACK_WEEKS + 1) * 7 * 86400;
  const rets = alignedReturns(cut, since);
  const weeks = rets[0]?.length ?? 0;
  if (weeks < MIN_WEEKS) return null;
  const mu = rets.map((r) => (r.reduce((a, b) => a + b, 0) / r.length) * WEEKS_PER_YEAR);
  const cov = rets.map((a) => rets.map((b) => covariance(a, b) * WEEKS_PER_YEAR));
  k = Math.min(k, n);
  const { Q } = buildQubo(mu, cov, k);
  let x = anneal(Q);
  if (x.reduce((a, b) => a + b, 0) !== k) {
    // a penalidade devia impedir isto; se acontecer, fica com os k de melhor equilíbrio individual
    const score = mu.map((m, i) => m - RISK_AVERSION * cov[i][i]);
    const top = score.map((s, i) => [s, i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]).slice(0, k).map(([, i]) => i);
    x = mu.map((_, i) => (top.includes(i) ? 1 : 0));
  }
  const chosen = x.flatMap((v, i) => (v ? [i] : []));
  const w = 1 / k;
  let v = 0;
  for (const i of chosen) for (const j of chosen) v += w * w * cov[i][j];
  return { chosen, expectedPct: chosen.reduce((s, i) => s + w * mu[i], 0) * 100, volPct: Math.sqrt(Math.max(0, v)) * 100, weeks };
}
