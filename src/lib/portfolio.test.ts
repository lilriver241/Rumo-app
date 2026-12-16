import { describe, expect, it } from 'vitest';
import { daySec, eurReport, history, periodGain, Operation, positions, Serie, simBalance, totals } from './portfolio';

const op = (p: Partial<Operation>): Operation => ({ id: Math.random().toString(), date: '2026-01-10', symbol: 'EDP.LS', name: 'EDP', currency: 'EUR', side: 'compra', quantity: 10, price: 4, fees: 0, mode: 'real', ...p });

describe('carteira', () => {
  it('preço médio com comissões e ganho nas vendas', () => {
    const { list, error } = positions([op({ fees: 1 }), op({ date: '2026-02-10', price: 5, fees: 1 }), op({ date: '2026-03-10', side: 'venda', quantity: 5, price: 6, fees: 1 })]);
    expect(error).toBeNull();
    expect(list[0].quantity).toBe(15);
    expect(list[0].avgPrice).toBeCloseTo(4.6); // 92 € / 20
    expect(list[0].realized).toBeCloseTo(5 * 6 - 1 - 5 * 4.6);
  });
  it('ordena por data, seja qual for a ordem de registo', () => {
    expect(positions([op({ date: '2026-03-01', side: 'venda' }), op({})]).error).toBeNull();
  });
  it('avisa quando a venda é maior do que a posição', () => {
    expect(positions([op({}), op({ date: '2026-02-01', side: 'venda', quantity: 11 })]).error).toContain('01/02/2026');
  });
  it('não mistura moedas e assinala ativos sem cotação', () => {
    const { list } = positions([op({}), op({ symbol: 'AAPL', currency: 'USD', price: 200, quantity: 1 }), op({ symbol: 'GALP.LS' })]);
    const t = totals(list, { 'EDP.LS': 5, AAPL: 210 });
    expect(t).toHaveLength(2);
    expect(t[0]).toMatchObject({ currency: 'EUR', value: 50, gain: 10, missing: 1 });
    expect(t[1]).toMatchObject({ currency: 'USD', value: 210, gain: 10, missing: 0 });
  });
});

describe('em euros', () => {
  const fx: Serie = [[daySec('2026-01-01'), 1.0], [daySec('2026-06-01'), 1.25]];
  const aapl = (p: Partial<Operation>) => op({ symbol: 'AAPL', currency: 'USD', price: 100, quantity: 10, ...p });
  it('usa o câmbio do dia da compra e o de hoje', () => {
    const r = eurReport([aapl({})], { AAPL: 150 }, { AAPL: 'Ação' }, fx, '2026-07-01');
    expect(r.netInvested).toBeCloseTo(1000);
    expect(r.value).toBeCloseTo(1200);
    expect(r.taxIfSold).toBeCloseTo(56);
  });
  it('nas vendas saem primeiro as compras mais antigas', () => {
    const ops = [op({ price: 4 }), op({ date: '2026-02-10', price: 6 }), op({ date: '2026-03-10', side: 'venda', price: 7 })];
    const r = eurReport(ops, { 'EDP.LS': 7 }, {}, fx, '2026-07-01');
    expect(r.yearGain).toBeCloseTo(30);
    expect(r.yearTax).toBeCloseTo(8.4);
    expect(r.taxIfSold).toBeCloseTo(2.8);
  });
  it('a perda por realizar abate ao imposto do ano', () => {
    const ops = [op({ price: 4 }), op({ date: '2026-02-10', price: 9 }), op({ date: '2026-03-10', side: 'venda', price: 7 })];
    expect(eurReport(ops, { 'EDP.LS': 7 }, {}, fx, '2026-07-01').taxIfSold).toBeCloseTo(-5.6);
  });
  it('evolução comparada com o mesmo dinheiro noutro ativo', () => {
    const s: Serie = [[daySec('2026-01-01'), 4], [daySec('2026-01-12'), 5]];
    const b: Serie = [[daySec('2026-01-01'), 10], [daySec('2026-01-12'), 11]];
    const h = history([op({})], { 'EDP.LS': s }, b, fx, '2026-01-12');
    expect(h).toHaveLength(3);
    expect(h[0]).toMatchObject({ value: 40, invested: 40, benchmark: 40 });
    expect(h[2]).toMatchObject({ value: 50, invested: 40, benchmark: 44 });
  });
  it('saldo simulado', () => {
    expect(simBalance(1000, [op({ fees: 1 }), op({ side: 'venda', quantity: 5, price: 6, fees: 1 })], fx)).toBeCloseTo(1000 - 41 + 29);
  });
});

describe('ganho do período', () => {
  const p = (value: number, invested: number) => ({ day: 0, value, invested, benchmark: 0 });
  it('não confunde reforços com ganhos', () => {
    expect(periodGain([p(100, 100), p(220, 200)])).toEqual({ gain: 20, pct: 10 });
  });
  it('na conta simulada conta com o dinheiro parado', () => {
    expect(periodGain([p(100, 100), p(150, 100)], 900)).toEqual({ gain: 50, pct: 5 });
    expect(periodGain([], 0)).toEqual({ gain: 0, pct: null });
  });
});
