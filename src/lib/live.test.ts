import { describe, expect, it } from 'vitest';
import { fromFinnhub, parseFinnhub, parseKraken, toFinnhub, toKraken, withQuote } from './live';
import { AssetSummary } from './market';

const D = Date.UTC(2026, 11, 15) / 1000;
const a: AssetSummary = { symbol: 'AAPL', name: 'Apple', kind: 'Ação', currency: 'USD', file: '', last: 100, prevClose: 90, time: D + 50000, spark: [90, 100], updatedAt: new Date((D + 80000) * 1000).toISOString() };
const q = (sec: number, price = 110) => ({ price, time: sec * 1000, source: 'Finnhub' as const });

describe('preços ao vivo', () => {
  it('símbolos', () => {
    expect(toKraken('BTC-EUR')).toBe('BTC/EUR');
    expect(fromFinnhub(toFinnhub('BRK-B'))).toBe('BRK-B');
  });
  it('lê mensagens e ignora lixo', () => {
    expect(parseKraken('{"channel":"ticker","type":"update","data":[{"symbol":"BTC/EUR","last":41000.5}]}', 5)).toEqual({ 'BTC-EUR': { price: 41000.5, time: 5, source: 'Kraken' } });
    expect(parseKraken('{"channel":"heartbeat"}', 5)).toEqual({});
    expect(parseKraken('xx', 5)).toEqual({});
    expect(parseFinnhub('{"type":"trade","data":[{"s":"AAPL","p":2,"t":20},{"s":"AAPL","p":1,"t":10},{"s":"X","p":0,"t":1}]}')).toEqual({ AAPL: { price: 2, time: 20, source: 'Finnhub' } });
    expect(parseFinnhub('{"type":"ping"}')).toEqual({});
  });
  it('na mesma sessão mantém o fecho anterior; numa nova, usa o último fecho', () => {
    expect(withQuote(a, q(D + 85000))).toMatchObject({ last: 110, prevClose: 90 });
    expect(withQuote(a, q(D + 86400 + 60000))).toMatchObject({ last: 110, prevClose: 100 });
  });
  it('ignora preços mais antigos do que os publicados', () => {
    expect(withQuote(a, q(D + 60000))).toBe(a);
    expect(withQuote(a, undefined)).toBe(a);
  });
});
