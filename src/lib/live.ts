// Preços ao vivo: traduz símbolos e mensagens das fontes, e junta-os à lista de ativos.
import { AssetSummary } from './market';

export type Quote = { price: number; time: number; source: 'Kraken' | 'Finnhub' };
export type Quotes = Record<string, Quote>;

/** "BTC-EUR" → "BTC/EUR" */
export const toKraken = (symbol: string) => symbol.replace('-', '/');
export const fromKraken = (pair: string) => pair.replace('/', '-');
/** "BRK-B" → "BRK.B" */
export const toFinnhub = (symbol: string) => symbol.replace('-', '.');
export const fromFinnhub = (symbol: string) => symbol.replace('.', '-');

export const isCrypto = (a: Pick<AssetSummary, 'kind' | 'currency'>) => a.kind === 'Cripto' && a.currency === 'EUR';
export const isUs = (a: Pick<AssetSummary, 'kind' | 'currency'>) => a.kind === 'Ação' && a.currency === 'USD';

const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseKraken(raw: string, now: number): Quotes {
  const out: Quotes = {};
  try {
    const m = JSON.parse(raw);
    if (m?.channel !== 'ticker' || !Array.isArray(m.data)) return out;
    for (const d of m.data) if (typeof d?.symbol === 'string' && ok(d.last)) out[fromKraken(d.symbol)] = { price: d.last, time: now, source: 'Kraken' };
  } catch {}
  return out;
}

export function parseFinnhub(raw: string): Quotes {
  const out: Quotes = {};
  try {
    const m = JSON.parse(raw);
    if (m?.type !== 'trade' || !Array.isArray(m.data)) return out;
    for (const d of m.data) {
      if (typeof d?.s !== 'string' || !ok(d.p) || !ok(d.t)) continue;
      const s = fromFinnhub(d.s);
      if (!out[s] || d.t >= out[s].time) out[s] = { price: d.p, time: d.t, source: 'Finnhub' };
    }
  } catch {}
  return out;
}

const day = (sec: number) => Math.floor(sec / 86400);

/** Aplica o preço ao vivo. Numa sessão nova, a variação passa a contar desde o último fecho publicado. */
export function withQuote(a: AssetSummary, q: Quote | undefined): AssetSummary {
  if (!q) return a;
  const t = q.time / 1000;
  // um negócio anterior ao que já está publicado não acrescenta nada
  if (day(t) < day(a.time) || q.time < Date.parse(a.updatedAt)) return a;
  return { ...a, last: q.price, prevClose: day(t) > day(a.time) ? a.last : a.prevClose, spark: [...a.spark.slice(0, -1), q.price] };
}
