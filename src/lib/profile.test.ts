import { describe, expect, it } from 'vitest';
import { categoryOf, todayIso } from './budget';
import { formatNumberInput, formatTyping, parseNumberInput, profileFromAnswers } from './profile';

describe('profileFromAnswers', () => {
  it('cria um perfil sem dados de exemplo', () => {
    const p = profileFromAnswers({ name: ' Pedro ', income: 2500, saved: 8000, monthlySaving: 700, housePrice: 220_000, young: true, otherDebtMonthly: 100 });
    expect(p.name).toBe('Pedro');
    expect(p.transactions).toEqual([]);
    expect(p.sample).toBe(false);
    expect(p.mortgage.price).toBe(220_000);
    expect(p.mortgage.householdIncome).toBe(2500);
    expect(p.goals[0].target).toBe((2500 - 700 - 100) * 6);
  });
  it('usa um preço de referência se ainda não há casa em vista', () => {
    expect(profileFromAnswers({ name: '', income: 2000, saved: 0, monthlySaving: 0, housePrice: 0, young: false, otherDebtMonthly: 0 }).mortgage.price).toBe(250_000);
  });
});

describe('números', () => {
  it('formata com espaço de milhares e vírgula decimal', () => {
    expect(formatNumberInput(250000)).toBe('250 000');
    expect(formatNumberInput(3.3)).toBe('3,3');
    expect(formatNumberInput(1234.5)).toBe('1 234,5');
  });
  it('lê formatos comuns', () => {
    expect(parseNumberInput('250 000')).toBe(250000);
    expect(parseNumberInput('250.000')).toBe(250000);
    expect(parseNumberInput('1.234,56 €')).toBeCloseTo(1234.56);
    expect(parseNumberInput('3,3')).toBeCloseTo(3.3);
    expect(parseNumberInput('3.3')).toBeCloseTo(3.3);
    expect(parseNumberInput('')).toBe(0);
  });
});

describe('categorias', () => {
  it('a categoria escolhida ganha à dedução', () => {
    expect(categoryOf({ date: '2026-12-01', description: 'Continente', amount: -10, category: 'Restaurantes' })).toBe('Restaurantes');
    expect(categoryOf({ date: '2026-12-01', description: 'Continente', amount: -10 })).toBe('Supermercado');
  });
  it('todayIso usa a data local', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('suggestedBudgets', () => {
  it('reparte o valor disponível pelas categorias', async () => {
    const { suggestedBudgets } = await import('./profile');
    const b = suggestedBudgets(1600);
    const total = Object.values(b).reduce((a, v) => a + v, 0);
    expect(Math.abs(total - 1600)).toBeLessThanOrEqual(40);
    expect(b['Habitação']).toBeGreaterThan(b['Saúde']);
  });
});

describe('formatTyping', () => {
  it('agrupa milhares enquanto se escreve', () => {
    expect(formatTyping('230000')).toBe('230 000');
    expect(formatTyping('230 0000')).toBe('2 300 000');
    expect(formatTyping('1234,5')).toBe('1 234,5');
    expect(formatTyping('3.3')).toBe('3,3');
    expect(formatTyping('0,85')).toBe('0,85');
    expect(formatTyping('')).toBe('');
  });
});
