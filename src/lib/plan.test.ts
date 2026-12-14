import { describe, expect, it } from 'vitest';
import { monthlyPayment } from './credit';
import { healthScore } from './health';
import { amortizationByYear, amortizeVsInvest, freeCashAfterGoals, goalStatus, savingsPath } from './plan';
import { DEFAULT_PRODUCTS } from './savings';

describe('savingsPath', () => {
  it('sem juros cresce linearmente', () => {
    const p = savingsPath(1000, 100, 12);
    expect(p).toHaveLength(13);
    expect(p[12]).toBeCloseTo(2200, 6);
  });
  it('com juros fica acima do linear', () => {
    expect(savingsPath(1000, 100, 12, 3)[12]).toBeGreaterThan(2200);
  });
});

describe('amortizationByYear', () => {
  const plan = amortizationByYear(200_000, 4, 360);
  it('tem um ano por cada 12 meses e acaba a zero', () => {
    expect(plan).toHaveLength(30);
    expect(plan[29].balance).toBeCloseTo(0, 2);
  });
  it('capital amortizado soma o empréstimo e juros + capital = prestações', () => {
    const cap = plan.reduce((a, y) => a + y.principal, 0);
    const int = plan.reduce((a, y) => a + y.interest, 0);
    expect(cap).toBeCloseTo(200_000, 2);
    expect(cap + int).toBeCloseTo(monthlyPayment(200_000, 4, 360) * 360, 2);
  });
  it('no início paga-se mais juros do que capital', () => {
    expect(plan[0].interest).toBeGreaterThan(plan[0].principal);
    expect(plan[29].interest).toBeLessThan(plan[29].principal);
  });
});

describe('amortizeVsInvest', () => {
  const base = { balance: 200_000, annualRatePct: 4, monthsLeft: 360, amount: 10_000, years: 10, commissionPct: 0.5, product: DEFAULT_PRODUCTS[3] };
  it('amortizar baixa a prestação e poupa juros', () => {
    const r = amortizeVsInvest(base);
    expect(r.commission).toBeCloseTo(50, 6);
    expect(r.newPayment).toBeLessThan(r.oldPayment);
    expect(r.interestSaved).toBeGreaterThan(0);
  });
  it('no ponto de equilíbrio os dois caminhos valem o mesmo', () => {
    const r = amortizeVsInvest(base);
    const at = amortizeVsInvest({ ...base, product: { ...base.product, grossReturnPct: r.breakEvenGrossPct } });
    expect(at.investValue).toBeCloseTo(r.amortizeValue, 0);
  });
});

describe('metas', () => {
  it('goalStatus calcula progresso e meses', () => {
    const g = goalStatus({ id: 'a', name: 'Viagem', target: 2000, saved: 500, monthly: 250 });
    expect(g.progressPct).toBe(25);
    expect(g.months).toBe(6);
    expect(goalStatus({ ...g, saved: 2500 }).months).toBe(0);
    expect(goalStatus({ ...g, monthly: 0 }).months).toBe(Infinity);
  });
  it('freeCashAfterGoals ignora metas já cumpridas', () => {
    const goals = [
      { id: 'a', name: 'A', target: 1000, saved: 0, monthly: 200 },
      { id: 'b', name: 'B', target: 1000, saved: 1000, monthly: 300 },
    ];
    expect(freeCashAfterGoals(2000, 1200, goals)).toBe(600);
  });
});

describe('healthScore', () => {
  it('fica entre 0 e 100 e premeia bons hábitos', () => {
    const good = healthScore({ savingsRatePct: 30, emergencyMonths: 6, dstiPct: 25, idleCash: 0 });
    const bad = healthScore({ savingsRatePct: -10, emergencyMonths: 0, dstiPct: 60, idleCash: 5000 });
    expect(good).toBe(100);
    expect(bad).toBeGreaterThanOrEqual(0);
    expect(good).toBeGreaterThan(bad);
  });
});
