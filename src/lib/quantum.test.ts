import { describe, expect, it } from 'vitest';
import { Bot, runBot } from './bot';
import { AssetData, Candle } from './market';
import { anneal, buildQubo, energy, pickSize, quantumPick } from './quantum';
import { Serie } from './portfolio';

const DAY = 86400;
const t0 = Date.UTC(2024, 0, 1) / 1000;
const iso = (i: number) => new Date((t0 + i * DAY) * 1000).toISOString().slice(0, 10);
const serie = (f: (i: number) => number, n = 500): Serie => Array.from({ length: n }, (_, i) => [t0 + i * DAY + 3600, f(i)]);
const asset = (symbol: string, f: (i: number) => number, n = 700): AssetData => ({
  symbol, name: symbol, kind: 'Ação', currency: 'EUR', updatedAt: '', lastClosed: true,
  candles: Array.from({ length: n }, (_, i): Candle => [t0 + i * DAY + 3600, f(Math.max(0, i - 1)), 0, 0, f(i), 0]),
});
const free = { commission: 0, commissionPct: 0, fxPct: 0, spreadPct: 0 };
const wiggle = (i: number) => 1 + 0.01 * Math.sin(i * 1.7);
const grow = (g: number) => (i: number) => 100 * Math.pow(1 + g, i) * wiggle(i);

describe('otimizador quântico', () => {
  it('o recozimento encontra o mínimo exato do QUBO', () => {
    const mu = [0.12, 0.03, 0.2, -0.05, 0.08, 0.15];
    const cov = mu.map((_, i) => mu.map((_, j) => (i === j ? 0.04 + 0.01 * i : 0.01 * Math.cos(i + j))));
    for (const k of [1, 2, 3, 4]) {
      const { Q, offset } = buildQubo(mu, cov, k);
      let best = Infinity;
      for (let m = 0; m < 1 << mu.length; m++) best = Math.min(best, energy(Q, mu.map((_, i) => (m >> i) & 1), offset));
      const x = anneal(Q);
      expect(x.reduce((a, b) => a + b, 0)).toBe(k);
      expect(energy(Q, x, offset)).toBeCloseTo(best, 9);
    }
  });
  it('escolhe os que sobem e ignora os que descem', () => {
    const s = [serie(grow(0.001)), serie(grow(-0.001)), serie(grow(0.002)), serie(grow(-0.002))];
    const p = quantumPick(s, t0 + 500 * DAY)!;
    expect(p.chosen).toEqual([0, 2]);
    expect(p.expectedPct).toBeGreaterThan(0);
  });
  it('sem histórico suficiente não escolhe', () => {
    expect(quantumPick([serie(grow(0.001), 60)], t0 + 60 * DAY)).toBeNull();
    expect(pickSize(1)).toBe(1);
    expect(pickSize(5)).toBe(3);
  });
});

describe('bot quântico', () => {
  const bot = (p: Partial<Bot> = {}): Bot => ({ id: 'q', name: 'q', strategy: 'quantico', symbols: ['A', 'B', 'C', 'D'], capital: 1000, start: iso(400), created: iso(400), maxLossPct: 0, stopPct: 0, costs: free, endedOn: null, ...p });
  // A e B sobem até ao dia 500, depois descem; C e D fazem o contrário
  const turn = (up: boolean) => (i: number) => (i < 500 === up ? 100 * Math.pow(1.002, i) : 100 * Math.pow(1.002, 500) * Math.pow(up ? 0.998 : 1.002, i - 500)) * wiggle(i) * (up ? 1 : 0.5);
  const flip = (up: boolean) => (i: number) => (up ? turn(true)(i) : 100 * Math.pow(i < 500 ? 0.999 : 1.003, i < 500 ? i : i - 500) * (i < 500 ? 1 : Math.pow(0.999, 500)) * wiggle(i));
  const data = [asset('A', flip(true)), asset('B', flip(true)), asset('C', flip(false)), asset('D', flip(false))];

  it('compra metade dos ativos e roda quando a tendência muda', () => {
    const r = runBot(bot(), data, []);
    const first = r.trades.filter((t) => t.day === r.trades[0].day);
    expect(first.map((t) => t.symbol).sort()).toEqual(['A', 'B']);
    expect(first.every((t) => t.side === 'compra')).toBe(true);
    expect(r.trades.some((t) => t.side === 'venda' && t.symbol === 'A')).toBe(true);
    expect(r.positions.map((p) => p.symbol).sort()).toEqual(['C', 'D']);
    expect(r.cash).toBeGreaterThanOrEqual(-1e-9);
  });
  it('negoceia no máximo uma vez por mês por ativo', () => {
    const r = runBot(bot(), data, []);
    const keys = r.trades.map((t) => `${t.symbol}|${t.side}|${new Date(t.day * 1000).toISOString().slice(0, 7)}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('não usa o futuro: cortar o histórico não muda o que já fez', () => {
    const full = runBot(bot(), data, []);
    const cut = runBot(bot(), data.map((a) => ({ ...a, candles: a.candles.slice(0, 560) })), []);
    expect(full.points.slice(0, cut.points.length)).toEqual(cut.points);
  });
});
