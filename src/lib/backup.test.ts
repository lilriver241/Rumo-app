import { describe, expect, it } from 'vitest';
import type { AppState } from '@/state/store';
import { makeBackup, migrateV1, parseBackup } from './backup';
import { Operation } from './portfolio';
import { ticketNumber, ticketText } from './ticket';

const op: Operation = { id: '1797400000000-ab12c', date: '2026-12-16', symbol: 'AAPL', name: 'Apple', currency: 'USD', side: 'compra', quantity: 2, price: 100, fees: 1, mode: 'simulada' };
const botA = { id: 'b1', name: 'Bot', strategy: 'mensal', symbols: ['VWCE.DE'], capital: 1000, start: '2026-01-01', created: '2026-12-16', maxLossPct: 20, stopPct: 0, costs: { commission: 1, commissionPct: 0, fxPct: 0, spreadPct: 0 }, endedOn: null };
const model = { account: 'simulada', favorites: ['A'], bots: [], simCash: 10, operations: [], signalDecisions: {}, orderCosts: { commission: 1, spreadPct: 0.1 }, lastBackup: null } as unknown as AppState;
const mine = { ...model, simCash: 1500, favorites: ['B', 'C'], bots: [botA], operations: [op], signalDecisions: { a: 'segui' } } as AppState;
const now = new Date('2026-12-16T08:00:00Z');
const edit = (f: (d: Record<string, any>) => void) => {
  const j = JSON.parse(makeBackup(mine, now));
  f(j);
  return parseBackup(JSON.stringify(j), model);
};

describe('cópia de segurança', () => {
  it('guardar e repor devolve os mesmos dados', () => {
    const r = parseBackup(makeBackup(mine, now), model);
    expect(r).toEqual({ ok: true, createdAt: now.toISOString(), state: { ...mine, lastBackup: now.toISOString() } });
  });
  it('recusa ficheiros estranhos, estragados ou de versões futuras', () => {
    expect(parseBackup('olá', model).ok).toBe(false);
    expect(parseBackup('{"a":1}', model).ok).toBe(false);
    expect(edit((j) => (j.version = 2)).ok).toBe(false);
    expect(edit((j) => (j.data.simCash = 'muito')).ok).toBe(false);
    expect(edit((j) => (j.data.operations[0].quantity = -1)).ok).toBe(false);
    expect(edit((j) => (j.data.favorites = [1])).ok).toBe(false);
    expect(edit((j) => (j.data.bots[0].strategy = 'magia')).ok).toBe(false);
    expect(edit((j) => (j.data.bots[0].costs = {})).ok).toBe(false);
    expect(edit((j) => j.data.operations.push({ ...op, id: 'x', side: 'venda', quantity: 5 })).ok).toBe(false);
  });
  it('aceita cópias sem campos novos e ignora campos desconhecidos', () => {
    const r = edit((j) => {
      delete j.data.orderCosts.spreadPct;
      j.data.estranho = 1;
    });
    expect(r.ok && r.state.orderCosts.spreadPct).toBe(0.1);
    expect(r.ok && 'estranho' in r.state).toBe(false);
  });
});

describe('passagem da versão com finanças pessoais', () => {
  const old = { income: 2900, goals: [{ id: 'x' }], operations: [{ ...op, mode: 'real' }], simCash: 500, lastBackup: '2026-12-16T07:30:00.000Z' };
  it('traz a carteira e deixa o resto de fora', () => {
    const s = migrateV1(old, model);
    expect(s.operations).toHaveLength(1);
    expect(s.account).toBe('real');
    expect(s.simCash).toBe(500);
    expect(s.lastBackup).toBe(old.lastBackup);
    expect('income' in s).toBe(false);
  });
  it('dados estragados não impedem a app de abrir', () => {
    expect(migrateV1(null, model)).toMatchObject({ operations: [], account: 'simulada' });
    expect(migrateV1({ operations: 'x' }, model)).toEqual(model);
  });
});

describe('ticket', () => {
  it('número estável e texto sempre marcado como simulação', () => {
    expect(ticketNumber(op)).toBe('SIM-20261216-AB12C');
    const txt = ticketText(op, 180);
    expect(txt).toContain('OPERAÇÃO SIMULADA');
    expect(txt).toContain('Não é um comprovativo');
  });
});
