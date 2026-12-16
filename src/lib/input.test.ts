import { describe, expect, it } from 'vitest';
import { formatNumberInput, formatTyping, parseAmount, parseDate, parseNumberInput, todayIso } from './input';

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

describe('datas e valores', () => {
  it('lê valores e datas no formato português', () => {
    expect(parseAmount('-1.234,56')).toBeCloseTo(-1234.56);
    expect(parseAmount('12.30')).toBeCloseTo(12.3);
    expect(parseDate('05/12/2026')).toBe('2026-12-05');
    expect(parseDate('ontem')).toBeNull();
  });
  it('todayIso usa a data local', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
