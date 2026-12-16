import { describe, expect, it } from 'vitest';
import { Bot, compareStrategies, runBot, sinceCreated, starterBots, STRATEGIES, yearsBefore } from './bot';
import { AssetData, Candle } from './market';

const DAY = 86400;
const t0 = Date.UTC(2024, 0, 1) / 1000;
const iso = (i: number) => new Date((t0 + i * DAY) * 1000).toISOString().slice(0, 10);
const asset = (f: (i: number) => number, n = 600, p: Partial<AssetData> = {}): AssetData => ({
  symbol: 'A', name: 'A', kind: 'Ação', currency: 'EUR', updatedAt: '', lastClosed: true,
  candles: Array.from({ length: n }, (_, i): Candle => [t0 + i * DAY + 3600, f(Math.max(0, i - 1)), 0, 0, f(i), 0]), ...p,
});
const free = { commission: 0, commissionPct: 0, fxPct: 0, spreadPct: 0 };
const bot = (p: Partial<Bot>): Bot => ({ id: 'b', name: 'b', strategy: 'mm200', symbols: ['A'], capital: 1000, start: iso(250), created: iso(250), maxLossPct: 0, stopPct: 0, costs: free, endedOn: null, ...p });
const up = (i: number) => 100 + i;
const peak = (i: number) => (i < 400 ? 100 + i : 900 - i);

describe('bot', () => {
  it('numa subida contínua, compra uma vez e iguala comprar e manter', () => {
    const r = runBot(bot({}), [asset(up)], []);
    expect(r.trades).toHaveLength(1);
    const p = r.points.at(-1)!;
    expect(p.value).toBeCloseTo(p.hold, 2);
    expect(p.value).toBeCloseTo((1000 * up(599)) / up(249), 1);
    expect(r.next).toEqual([]);
  });
  it('vende quando a regra sai e nunca gasta mais do que tem', () => {
    const r = runBot(bot({ costs: { commission: 1, commissionPct: 0.1, fxPct: 0.2, spreadPct: 0.1 } }), [asset(peak)], []);
    expect(r.trades.map((x) => x.side)).toEqual(['compra', 'venda']);
    expect(r.trades[1].gainEur).toBeDefined();
    expect(r.positions).toEqual([]);
    expect(r.points.at(-1)!.value).toBeCloseTo(r.cash, 6);
    expect(r.cash).toBeGreaterThanOrEqual(0);
  });
  it('não usa o futuro: cortar o histórico não muda o que já fez', () => {
    const full = runBot(bot({}), [asset(peak)], []);
    const cut = runBot(bot({}), [asset(peak, 450)], []);
    expect(full.points.slice(0, cut.points.length)).toEqual(cut.points);
  });
  it('o plano para amanhã é o que acaba por fazer', () => {
    const sellDay = runBot(bot({}), [asset(peak)], []).trades[1].day;
    const i = (sellDay - t0) / DAY;
    const r = runBot(bot({}), [asset(peak, i)], []);
    expect(r.next).toMatchObject([{ side: 'venda', symbol: 'A' }]);
  });
  it('perda máxima vende tudo e para de vez', () => {
    const r = runBot(bot({ strategy: 'mensal', start: iso(390), maxLossPct: 5 }), [asset((i) => (i < 400 ? 500 : Math.max(50, 500 - (i - 400) * 10)))], []);
    expect(r.stopped).toContain('5%');
    expect(r.positions).toEqual([]);
    expect(r.next).toEqual([]);
    expect(r.trades.at(-1)!.side).toBe('venda');
  });
  it('travão por ativo vende e não volta a entrar logo a seguir', () => {
    const r = runBot(bot({ stopPct: 5 }), [asset((i) => (i === 300 ? 250 : up(i)))], []);
    expect(r.trades.filter((x) => x.side === 'venda')).toHaveLength(1);
    expect(r.trades).toHaveLength(2);
  });
  it('mensal: uma compra por mês, no máximo 12', () => {
    const r = runBot(bot({ strategy: 'mensal', start: iso(0) }), [asset(up)], []);
    expect(r.trades).toHaveLength(12);
    expect(new Set(r.trades.map((x) => new Date(x.day * 1000).toISOString().slice(0, 7))).size).toBe(12);
    expect(r.cash).toBeCloseTo(0, 1);
  });
  it('criado hoje: ainda sem sessões, mas já diz o que quer fazer', () => {
    const b = bot({ start: iso(600), created: iso(600) });
    const r = runBot(b, [asset(up)], []);
    expect(r.points).toEqual([]);
    expect(r.next).toMatchObject([{ side: 'compra' }]);
    expect(r.next[0].eur).toBeLessThanOrEqual(1000);
    expect(sinceCreated(b, r)).toBeNull();
  });
  it('separa o teste do passado do que fez desde que foi criado', () => {
    const b = bot({ created: iso(550) });
    const r = runBot(b, [asset(up)], []);
    expect(sinceCreated(b, r)).toBeCloseTo((up(599) / up(549) - 1) * 100, 2);
  });
  it('assinala ativos sem dados', () => {
    expect(runBot(bot({ symbols: ['A', 'Z'] }), [asset(up)], []).missing).toEqual(['Z']);
  });
  it('comprar e manter dá o mesmo que o termo de comparação', () => {
    const r = runBot(bot({ strategy: 'manter', costs: { commission: 1, commissionPct: 0, fxPct: 0, spreadPct: 0.1 } }), [asset(peak)], []);
    expect(r.trades).toHaveLength(1);
    for (const p of r.points) expect(p.value).toBeCloseTo(p.hold, 6);
  });
  it('compara todas as estratégias, da melhor para a pior', () => {
    const c = compareStrategies(['A'], 1000, free, [asset(up, 1500)], [], iso(1499));
    expect(c).toHaveLength(STRATEGIES.length);
    for (let i = 1; i < c.length; i++) expect(c[i - 1].long!).toBeGreaterThanOrEqual(c[i].long!);
    expect(c.find((x) => x.strategy === 'manter')!.long!).toBeGreaterThan(c.find((x) => x.strategy === 'mensal')!.long!);
  });
  it('bots iniciais válidos e com identificadores diferentes', () => {
    const s = starterBots([], free, '2026-12-16', 100);
    expect(new Set(s.map((b) => b.id)).size).toBe(3);
    expect(s[2].symbols).toEqual(['VWCE.DE']);
    expect(yearsBefore('2028-02-29', 1)).toBe('2027-02-28');
  });
});
