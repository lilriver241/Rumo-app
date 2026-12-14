import { describe, expect, it } from 'vitest';
import { assetStats, Candle, describeForAI, maxDrawdown, rsi, sliceRange, sma, toWeekly } from './market';

const DAY = 86400;
const start = Date.UTC(2021, 0, 4) / 1000; // segunda-feira
const series = (closes: number[]): Candle[] => closes.map((c, i) => [start + i * DAY, c, c * 1.01, c * 0.99, c, 100]);

describe('market', () => {
  it('média móvel simples', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it('RSI é 100 numa subida contínua e ~0 numa descida', () => {
    const up = Array.from({ length: 30 }, (_, i) => 10 + i);
    expect(rsi(up).at(-1)).toBe(100);
    const down = up.slice().reverse();
    expect(rsi(down).at(-1)).toBeLessThan(1);
  });
  it('maior queda desde um máximo', () => {
    expect(maxDrawdown([100, 120, 90, 130])).toBeCloseTo(-25);
  });
  it('agrupa por semana e corta por período', () => {
    const c = series(Array.from({ length: 14 }, (_, i) => 100 + i));
    const w = toWeekly(c);
    expect(w).toHaveLength(2);
    expect(w[0][4]).toBe(106);
    expect(w[0][2]).toBeCloseTo(106 * 1.01);
    expect(sliceRange(c, '1M')).toHaveLength(14);
  });
  it('estatísticas e texto para a IA', () => {
    const c = series(Array.from({ length: 400 }, (_, i) => 100 * 1.001 ** i));
    const s = assetStats(c);
    expect(s.trend).toBe('subida');
    expect(s.change1y).toBeGreaterThan(40);
    expect(s.fromHigh52).toBeCloseTo(-0.99, 1); // máximo intradiário 1% acima do fecho
    const txt = describeForAI({ symbol: 'X', name: 'Teste', kind: 'ETF', currency: 'EUR' }, c);
    expect(txt).toContain('Tendência: subida');
  });
});
