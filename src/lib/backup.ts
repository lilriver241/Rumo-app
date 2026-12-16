// Cópia de segurança: um ficheiro de texto com tudo o que a pessoa registou.
// A chave da IA não entra: está guardada à parte e não deve sair do dispositivo.
import type { AppState } from '@/state/store';
import { Bot, STRATEGIES } from './bot';
import { Operation, positions } from './portfolio';

const VERSION = 1;

export function makeBackup(state: AppState, now: Date): string {
  const { lastBackup: _, ...data } = state;
  return JSON.stringify({ app: 'rumo', version: VERSION, createdAt: now.toISOString(), data }, null, 1);
}

export const backupName = (now: Date) => `rumo-copia-${now.toISOString().slice(0, 10)}.json`;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === 'string';
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const iso = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

const validOperation = (o: unknown): o is Operation =>
  isObj(o) && str(o.id) && iso(o.date) && str(o.symbol) && str(o.name) && str(o.currency) && (o.side === 'compra' || o.side === 'venda') && (o.mode === 'real' || o.mode === 'simulada') && num(o.quantity) && (o.quantity as number) > 0 && num(o.price) && (o.price as number) > 0 && num(o.fees);

const validBot = (b: unknown): b is Bot =>
  isObj(b) && str(b.id) && str(b.name) && STRATEGIES.some((s) => s.id === b.strategy) && Array.isArray(b.symbols) && b.symbols.length > 0 && b.symbols.every(str) && num(b.capital) && (b.capital as number) > 0 && iso(b.start) && iso(b.created) && num(b.maxLossPct) && num(b.stopPct) && (b.endedOn === null || iso(b.endedOn)) && isObj(b.costs) && ['commission', 'commissionPct', 'fxPct', 'spreadPct'].every((k) => num((b.costs as Record<string, unknown>)[k]));

/** Cada lista tem de trazer só elementos completos: um ficheiro estragado não pode partir a app. */
const LISTS: Partial<Record<keyof AppState, (v: unknown) => boolean>> = {
  operations: validOperation,
  favorites: str,
  bots: validBot,
};

/** Numa cópia ou versão antiga, começa na conta que tem registos reais. */
const accountFor = (ops: unknown): AppState['account'] => (Array.isArray(ops) && ops.some((o) => isObj(o) && o.mode === 'real') ? 'real' : 'simulada');

/** Da versão com finanças pessoais só passa o que é de investimento. O resto fica intacto onde estava. */
export function migrateV1(old: unknown, model: AppState): AppState {
  const parsed = parseBackup(JSON.stringify({ app: 'rumo', version: 1, createdAt: new Date(0).toISOString(), data: isObj(old) ? old : {} }), model);
  if (!parsed.ok) return model;
  return { ...parsed.state, lastBackup: isObj(old) && str(old.lastBackup) ? (old.lastBackup as string) : null };
}

function matches(value: unknown, model: unknown): boolean {
  if (typeof model === 'number') return num(value);
  if (isObj(model)) return isObj(value) && Object.entries(model).every(([k, m]) => !(k in value) || matches(value[k], m));
  return typeof value === typeof model;
}

export type ParsedBackup = { ok: true; state: AppState; createdAt: string } | { ok: false; error: string };

export function parseBackup(text: string, model: AppState): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Este ficheiro não é uma cópia do Rumo.' };
  }
  if (!isObj(raw) || raw.app !== 'rumo' || !isObj(raw.data) || !str(raw.createdAt) || Number.isNaN(Date.parse(raw.createdAt as string))) return { ok: false, error: 'Este ficheiro não é uma cópia do Rumo.' };
  if (!num(raw.version) || (raw.version as number) > VERSION) return { ok: false, error: 'Esta cópia foi feita numa versão mais recente do Rumo. Atualiza a app e tenta outra vez.' };
  const out: Record<string, unknown> = { ...model };
  if (!('account' in raw.data)) out.account = accountFor(raw.data.operations);
  for (const [k, m] of Object.entries(model) as [keyof AppState, unknown][]) {
    if (k === 'lastBackup' || !(k in raw.data)) continue;
    const v = raw.data[k];
    const check = LISTS[k];
    const good = check ? Array.isArray(v) && v.every(check) : matches(v, m);
    if (!good) return { ok: false, error: `A cópia está incompleta ou foi alterada (${k}). Não mudei nada.` };
    out[k] = isObj(m) ? { ...m, ...(v as object) } : v;
  }
  const state = out as unknown as AppState;
  for (const mode of ['real', 'simulada'] as const) {
    const { error } = positions(state.operations.filter((o) => o.mode === mode));
    if (error) return { ok: false, error: `As operações da cópia não batem certo: ${error} Não mudei nada.` };
  }
  return { ok: true, state: { ...state, lastBackup: raw.createdAt as string }, createdAt: raw.createdAt as string };
}
