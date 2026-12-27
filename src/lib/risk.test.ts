import { describe, expect, it } from 'vitest';
import type { Candle } from './market';
import type { Serie } from './portfolio';
import { alignedReturns, beta, correlation, covariance, eurCloses, portfolioRisk, portfolioVolatility, variance, versusMarket } from './risk';

const MONDAY = Date.UTC(2024, 0, 1) / 1000;
const W = 7 * 86400;
/** Uma série semanal a partir de retornos. */
const serie = (rets: number[], start = 100): Serie => {
  const out: Serie = [[MONDAY, start]];
  rets.forEach((r, i) => out.push([MONDAY + (i + 1) * W, out[i][1] * (1 + r)]));
  return out;
};
const wave = (n: number, k = 1) => Array.from({ length: n }, (_, i) => 0.02 * Math.sin(i * k + 0.3));

describe('covariância', () => {
  it('segue as fórmulas do exemplo com dois ativos', () => {
    const a = [0.01, -0.02, 0.03, 0];
    const b = [0.02, -0.01, 0.02, -0.01];
    // médias 0,5% e 0,5%; desvios (0,5 −2,5 2,5 −0,5) e (1,5 −1,5 1,5 −1,5), em pontos percentuais
    expect(covariance(a, b)).toBeCloseTo((0.005 * 0.015 + 0.025 * 0.015 + 0.025 * 0.015 + 0.005 * 0.015) / 4, 12);
    expect(variance(a)).toBeCloseTo(covariance(a, a), 12);
    expect(correlation(a, a)).toBeCloseTo(1);
    expect(correlation(a, a.map((x) => -x))).toBeCloseTo(-1);
    expect(beta(a.map((x) => 2 * x), a)).toBeCloseTo(2);
  });
  it('dois ativos que se mexem juntos não diversificam; opostos anulam-se', () => {
    const a = wave(60);
    expect(portfolioVolatility([0.5, 0.5], [a, a])).toBeCloseTo(portfolioVolatility([1], [a]));
    expect(portfolioVolatility([0.5, 0.5], [a, a.map((x) => -x)])).toBeCloseTo(0);
  });
});

describe('alinhamento', () => {
  it('usa só as semanas em que todos têm preço', () => {
    const a = serie([0.01, 0.02, 0.03]);
    const b = serie([0.01, 0.02, 0.03]).filter((_, i) => i !== 2);
    const [ra, rb] = alignedReturns([a, b], 0);
    expect(ra).toHaveLength(2);
    expect(rb[1]).toBeCloseTo(1.02 * 1.03 - 1);
  });
  it('converte dólares em euros com o câmbio de cada dia', () => {
    const c: Candle[] = [[MONDAY, 0, 0, 0, 110, 0], [MONDAY + W, 0, 0, 0, 110, 0]];
    const fx: Serie = [[MONDAY, 1.1], [MONDAY + W, 1]];
    expect(eurCloses(c, 'USD', fx).map((x) => x[1])).toEqual([100, 110]);
  });
});

describe('risco da carteira', () => {
  it('diversificação, beta e pares', () => {
    const m = wave(60);
    const series = { A: serie(m.map((x) => 1.5 * x)), B: serie(wave(60, 2.1)), C: serie(m) };
    const r = portfolioRisk(series, { A: 500, B: 300, C: 200 }, serie(m), 0)!;
    expect(r.weeks).toBe(60);
    expect(r.volatility).toBeLessThan(r.undiversified);
    expect(r.pairs[0]).toMatchObject({ a: 'A', b: 'C' });
    expect(r.pairs[0].correlation).toBeCloseTo(1);
    expect(r.beta).toBeGreaterThan(0.9);
  });
  it('sem histórico suficiente não inventa números', () => {
    expect(portfolioRisk({ A: serie(wave(10)) }, { A: 1 }, null, 0)).toBeNull();
    expect(portfolioRisk({}, {}, null, 0)).toBeNull();
  });
  it('faz as contas sem o mercado se este tiver pouco histórico em comum', () => {
    const r = portfolioRisk({ A: serie(wave(40)) }, { A: 1 }, serie(wave(5)), 0)!;
    expect(r.beta).toBeNull();
    expect(r.volatility).toBeCloseTo(r.undiversified);
  });
  it('beta de um ativo face ao mercado', () => {
    const m = wave(40);
    expect(versusMarket(serie(m.map((x) => 2 * x)), serie(m), 0)!.beta).toBeCloseTo(2, 1);
  });
});
