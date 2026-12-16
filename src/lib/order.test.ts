import { describe, expect, it } from 'vitest';
import { Candle } from './market';
import { OrderInput, pastScenarios, simulateOrder } from './order';

const costs = { commission: 1, commissionPct: 0.1, fxPct: 0.25, spreadPct: 0.05 };
const base: OrderInput = { side: 'compra', by: 'valor', amount: 1000, price: 200, currency: 'USD', rate: 0.9, whole: false, costs };

describe('ordem simulada', () => {
  it('por valor, o total com custos nunca passa do que se escreveu', () => {
    const r = simulateOrder(base)!;
    expect(r.totalEur).toBeLessThanOrEqual(1000);
    expect(r.totalEur).toBeGreaterThan(999.99);
    expect(r.gross + r.fees).toBeCloseTo(r.total, 8);
  });
  it('unidades inteiras arredondam para baixo', () => {
    const r = simulateOrder({ ...base, whole: true })!;
    expect(r.quantity).toBe(5);
    expect(simulateOrder({ ...base, amount: 100, whole: true })).toBeNull();
  });
  it('sem câmbio em euros', () => {
    expect(simulateOrder({ ...base, currency: 'EUR', rate: 1 })!.fxFee).toBe(0);
  });
  it('vender ao preço de equilíbrio devolve o que se pagou', () => {
    const b = simulateOrder(base)!;
    const s = simulateOrder({ ...base, side: 'venda', by: 'quantidade', amount: b.quantity, price: 200 * (1 + b.breakEvenPct / 100) })!;
    expect(s.quantity).toBe(b.quantity);
    expect(s.total).toBeCloseTo(b.total, 6);
  });
  it('a comissão maior do que o valor não dá ordem', () => {
    expect(simulateOrder({ ...base, amount: 0.5 })).toBeNull();
  });
});

describe('cenários do passado', () => {
  const c = (f: (i: number) => number): Candle[] => Array.from({ length: 800 }, (_, i) => [i * 86400, 1, 1, 1, f(i), 0]);
  it('subida constante: todos os períodos iguais e nenhum a perder', () => {
    const s = pastScenarios(c((i) => 1.001 ** i), 365)!;
    expect(s.bad).toBeCloseTo((1.001 ** 365 - 1) * 100, 6);
    expect(s.good).toBeCloseTo(s.bad, 6);
    expect(s.lossPct).toBe(0);
    expect(s.windows).toBe(435);
  });
  it('pouco histórico devolve null', () => {
    expect(pastScenarios(c(() => 1).slice(0, 400), 365)).toBeNull();
  });
});
