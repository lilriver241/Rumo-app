import { describe, expect, it } from 'vitest';
import { Operation, positions, totals } from './portfolio';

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
