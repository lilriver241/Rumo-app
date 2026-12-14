import { describe, expect, it } from 'vitest';
import { apr, debtServiceRatio, imt, monthlyPayment, monthsToGoal, simulateMortgage, stampDutyPurchase } from './credit';

describe('monthlyPayment', () => {
  it('sem juros divide o capital pelos meses', () => {
    expect(monthlyPayment(100_000, 0, 120)).toBeCloseTo(833.33, 2);
  });
  it('bate com a fórmula do método francês', () => {
    // 200 000 € a 30 anos, TAN 4%: 954,83 €
    expect(monthlyPayment(200_000, 4, 360)).toBeCloseTo(954.83, 2);
  });
  it('devolve 0 para capital ou prazo nulos', () => {
    expect(monthlyPayment(0, 4, 360)).toBe(0);
    expect(monthlyPayment(1000, 4, 0)).toBe(0);
  });
});

describe('imt (HPP, Continente, 2026)', () => {
  it('é zero até 106 346 €', () => {
    expect(imt(106_346)).toBe(0);
  });
  it('bate com a taxa média publicada no fim do 3.º escalão (1,7274%)', () => {
    expect(imt(198_347)).toBeCloseTo(3426.33, 2);
    expect(imt(198_347) / 198_347).toBeCloseTo(0.017274, 5);
  });
  it('bate com a taxa média publicada no fim do 4.º escalão (3,8361%)', () => {
    expect(imt(330_539) / 330_539).toBeCloseTo(0.038361, 5);
  });
  it('aplica a taxa marginal de 8% no 5.º escalão', () => {
    expect(imt(400_000)).toBeCloseTo(18_236.65, 2);
  });
  it('usa taxa única de 6% e 7,5% nos valores altos', () => {
    expect(imt(700_000)).toBeCloseTo(42_000, 2);
    expect(imt(1_200_000)).toBeCloseTo(90_000, 2);
  });
  it('isenção jovem: total até 330 539 € e parcial até 660 982 €', () => {
    expect(imt(300_000, true)).toBe(0);
    expect(imt(400_000, true)).toBeCloseTo(0.08 * (400_000 - 330_539), 2);
    expect(imt(700_000, true)).toBeCloseTo(42_000, 2);
  });
});

describe('stampDutyPurchase', () => {
  it('é 0,8% sem isenção e zero para jovens até ao limite', () => {
    expect(stampDutyPurchase(250_000)).toBeCloseTo(2000, 2);
    expect(stampDutyPurchase(250_000, true)).toBe(0);
    expect(stampDutyPurchase(400_000, true)).toBeCloseTo(3200, 2);
  });
});

describe('apr (TAEG)', () => {
  it('sem custos é a taxa efetiva da TAN', () => {
    const p = monthlyPayment(150_000, 4, 360);
    expect(apr(150_000, 0, p, 360)).toBeCloseTo(((1 + 4 / 1200) ** 12 - 1) * 100, 3);
  });
  it('custos e seguros aumentam a TAEG', () => {
    const p = monthlyPayment(150_000, 4, 360);
    expect(apr(150_000, 1500, p + 30, 360)).toBeGreaterThan(4.2);
  });
});

describe('simulateMortgage', () => {
  const base = {
    price: 250_000, financingPct: 90, years: 35, rateType: 'variable' as const, baseRate: 3.3, spread: 0.85,
    insuranceMonthly: 38, bankFees: 750, deedCosts: 1200, householdIncome: 2150, otherDebtMonthly: 0, young: true,
  };
  it('calcula empréstimo, cenários e dinheiro necessário', () => {
    const r = simulateMortgage(base);
    expect(r.loan).toBe(225_000);
    expect(r.nominalRate).toBeCloseTo(4.15, 10);
    expect(r.scenarios.map((s) => s.delta)).toEqual([-1, 0, 1]);
    expect(r.scenarios[0].payment).toBeLessThan(r.payment);
    // jovem até 330 539 €: sem IMT nem selo da compra
    expect(r.cashTotal).toBeCloseTo(25_000 + 225_000 * 0.006 + 750 + 1200, 2);
    expect(r.dsti).toBeCloseTo(((r.payment + 38) / 2150) * 100, 6);
  });
  it('taxa fixa ignora spread e não tem cenários', () => {
    const r = simulateMortgage({ ...base, rateType: 'fixed', baseRate: 3.4 });
    expect(r.nominalRate).toBe(3.4);
    expect(r.scenarios).toEqual([]);
  });
});

describe('auxiliares', () => {
  it('debtServiceRatio', () => {
    expect(debtServiceRatio(500, 2000)).toBe(25);
    expect(debtServiceRatio(500, 0)).toBe(0);
  });
  it('monthsToGoal', () => {
    expect(monthsToGoal(10_000, 4_000, 1_000)).toBe(6);
    expect(monthsToGoal(10_000, 12_000, 1_000)).toBe(0);
    expect(monthsToGoal(10_000, 0, 0)).toBe(Infinity);
  });
});
