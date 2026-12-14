import { describe, expect, it } from 'vitest';
import { categorize, parseAmount, parseDate, parseStatementCsv, SAMPLE_TRANSACTIONS, summarize } from './budget';
import { DEFAULT_PRODUCTS, project } from './savings';

describe('budget', () => {
  it('categoriza por palavra-chave', () => {
    expect(categorize('Continente Telheiras')).toBe('Supermercado');
    expect(categorize('Passe Navegante')).toBe('Transportes');
    expect(categorize('Loja desconhecida')).toBe('Outros');
  });
  it('lê valores e datas no formato português', () => {
    expect(parseAmount('-1.234,56')).toBeCloseTo(-1234.56);
    expect(parseAmount('12.30')).toBeCloseTo(12.3);
    expect(parseDate('05/12/2026')).toBe('2026-12-05');
    expect(parseDate('2026-12-05')).toBe('2026-12-05');
    expect(parseDate('ontem')).toBeNull();
  });
  it('importa um extrato CSV e ignora o cabeçalho', () => {
    const csv = 'Data;Descrição;Valor\n01/12/2026;Renda;-650,00\n02/12/2026;Salário;2.150,00\n';
    expect(parseStatementCsv(csv)).toEqual([
      { date: '2026-12-01', description: 'Renda', amount: -650 },
      { date: '2026-12-02', description: 'Salário', amount: 2150 },
    ]);
  });
  it('resume o mês', () => {
    const s = summarize(2150, SAMPLE_TRANSACTIONS);
    const spent = SAMPLE_TRANSACTIONS.reduce((a, t) => a - t.amount, 0);
    expect(s.spent).toBeCloseTo(spent, 6);
    expect(s.byCategory.reduce((a, c) => a + c.spent, 0)).toBeCloseTo(spent, 6);
    expect(s.savingsRatePct).toBeCloseTo(((2150 - spent) / 2150) * 100, 6);
  });
});

describe('savings', () => {
  const plan = { initial: 0, monthly: 100, years: 10 };
  it('com rentabilidade zero devolve o investido', () => {
    const p = project({ ...DEFAULT_PRODUCTS[0], grossReturnPct: 0 }, plan);
    expect(p.netValue).toBeCloseTo(12_000, 6);
  });
  it('rentabilidade maior dá valor líquido maior', () => {
    const [dp, , , etf] = DEFAULT_PRODUCTS.map((p) => project(p, plan));
    expect(etf.netValue).toBeGreaterThan(dp.netValue);
    expect(dp.netValue).toBeGreaterThan(12_000);
  });
  it('PPR paga menos imposto depois de 8 anos', () => {
    const ppr = DEFAULT_PRODUCTS[2];
    const seven = project(ppr, { initial: 10_000, monthly: 0, years: 7 });
    const gain7 = 10_000 * (1 + (ppr.grossReturnPct - ppr.annualCostPct) / 100) ** 7 - 10_000;
    expect(seven.netValue).toBeCloseTo(10_000 + gain7 * (1 - 0.216), 4);
  });
});
