import { describe, expect, it } from 'vitest';
import { Candle } from './market';
import { backtest, closedCandles, ruleState, RULES, signals } from './strategy';

const DAY = 86400;
const T0 = { costPct: 0, kind: 'Ação', taxes: false };
const start = Date.UTC(2021, 0, 4) / 1000;
const series = (closes: number[]): Candle[] => closes.map((c, i) => [start + i * DAY, i ? closes[i - 1] : c, Math.max(c, i ? closes[i - 1] : c), Math.min(c, i ? closes[i - 1] : c), c, 100]);
// sobe 300 dias, cai 150, volta a subir 250
const wave = series([...Array.from({ length: 300 }, (_, i) => 100 + i * 0.5), ...Array.from({ length: 150 }, (_, i) => 250 - i), ...Array.from({ length: 250 }, (_, i) => 100 + i)]);

describe('regras', () => {
  it('dá saída na queda e entrada na recuperação', () => {
    for (const r of ['mm200', 'cruzamento'] as const) expect(signals(wave, r).map((s) => s.side)).toEqual(['saida', 'entrada']);
  });
  it('não usa dados do futuro: o passado não muda quando chegam dias novos', () => {
    for (const r of RULES) {
      const full = ruleState(wave, r.id);
      for (const cut of [250, 400, 520]) expect(ruleState(wave.slice(0, cut), r.id)).toEqual(full.slice(0, cut));
    }
  });
  it('RSI entra depois de uma queda e sai depois de uma subida', () => {
    expect(signals(wave, 'rsi').map((s) => s.side)).toEqual(['entrada', 'saida']);
  });
});

describe('teste com o histórico', () => {
  it('sem custos e sempre dentro, a regra iguala comprar e manter', () => {
    const up = series(Array.from({ length: 500 }, (_, i) => 100 * 1.001 ** i));
    const b = backtest(up, 'mm200', T0)!;
    expect(b.rule.netPct).toBeCloseTo(b.hold.netPct, 8);
    expect(b.timeInPct).toBe(100);
    expect(b.trades).toBe(0);
  });
  it('executa na abertura do dia seguinte e cobra o custo em cada operação', () => {
    const b0 = backtest(wave, 'mm200', T0)!;
    const b1 = backtest(wave, 'mm200', { ...T0, costPct: 1 })!;
    const [out, inn] = signals(wave, 'mm200');
    const open = (i: number) => wave[i + 1][1];
    const expected = (open(out.index) / wave[200][1]) * (wave.at(-1)![4] / open(inn.index));
    expect(b0.rule.netPct).toBeCloseTo((expected - 1) * 100, 8);
    expect(1 + b1.rule.netPct / 100).toBeCloseTo(expected * 0.99 ** 4, 8);
    expect(b1.trades).toBe(1);
  });
  it('as duas metades multiplicadas dão o total', () => {
    const b = backtest(wave, 'cruzamento', { costPct: 0.2, kind: 'Ação' })!;
    const m = b.halves.reduce((a, h) => a * (1 + h.rule / 100), 1);
    expect(m).toBeCloseTo(b.ruleCurve.at(-1)!, 8);
  });
  it('imposto: quem mantém mais de 2 anos só paga sobre 90% do ganho', () => {
    const up = series(Array.from({ length: 200 + 800 }, (_, i) => 100 + i));
    const b = backtest(up, 'mm200', { costPct: 0, kind: 'Ação' })!;
    const gross = up.at(-1)![4] / up[200][1] - 1;
    expect(b.hold.netPct / 100).toBeCloseTo(gross * (1 - 0.28 * 0.9), 8);
    const c = backtest(up, 'mm200', { costPct: 0, kind: 'Cripto' })!;
    expect(c.hold.netPct / 100).toBeCloseTo(gross, 8);
  });
  it('dividendos entram para quem já tinha o ativo, já com imposto', () => {
    const flat = series(Array.from({ length: 400 }, () => 100));
    const b = backtest(flat, 'rsi', { costPct: 0, kind: 'Ação', dividends: [[start + 300 * DAY, 5]] })!;
    expect(b.hold.netPct).toBeCloseTo(3.6, 8);
    expect(b.dividends).toBe(1);
  });
  it('sem histórico suficiente devolve null', () => {
    expect(backtest(wave.slice(0, 220), 'mm200', T0)).toBeNull();
  });
});

describe('vela do dia', () => {
  const c = series([1, 2, 3]);
  const at = (h: number) => new Date((start + 2 * DAY + h * 3600) * 1000).toISOString();
  const C = (h: number, symbol: string, kind: string, lastClosed?: boolean) => closedCandles({ candles: c, updatedAt: at(h), symbol, kind, lastClosed });
  it('segue a indicação da bolsa quando existe', () => {
    expect(C(23, 'AAPL', 'Ação', false)).toHaveLength(2);
    expect(C(1, 'AAPL', 'Ação', true)).toHaveLength(3);
  });
  it('fica de fora enquanto o mercado está aberto', () => {
    expect(C(15, 'EDP.LS', 'Ação')).toHaveLength(2);
    expect(C(17, 'EDP.LS', 'Ação')).toHaveLength(3);
    expect(C(17, 'AAPL', 'Ação')).toHaveLength(2);
    expect(C(21, 'AAPL', 'Ação')).toHaveLength(3);
    expect(C(23, 'BTC-EUR', 'Cripto')).toHaveLength(2);
    expect(C(30, 'BTC-EUR', 'Cripto')).toHaveLength(3);
  });
});
