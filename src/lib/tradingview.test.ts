import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tvEmbed, tvSymbol } from './tradingview';

describe('símbolos do TradingView', () => {
  it('traduz cada bolsa', () => {
    expect(tvSymbol('VWCE.DE')).toBe('XETR:VWCE');
    expect(tvSymbol('EDP.LS')).toBe('EURONEXT:EDP');
    expect(tvSymbol('SAN.MC')).toBe('BME:SAN');
    expect(tvSymbol('BTC-EUR')).toBe('KRAKEN:BTCEUR');
    expect(tvSymbol('BRK-B')).toBe('NYSE:BRK.B');
    expect(tvSymbol('AAPL')).toBe('NASDAQ:AAPL');
  });
  it('todos os ativos da lista têm uma tradução válida', () => {
    const list = JSON.parse(readFileSync('data/watchlist.json', 'utf8')) as { symbol: string }[];
    for (const a of list) expect(tvSymbol(a.symbol)).toMatch(/^[A-Z]+:[A-Z0-9.]+$/);
  });
  it('o endereço do gráfico leva as opções inteiras', () => {
    const o = JSON.parse(decodeURIComponent(tvEmbed('EDP.LS', true).split('#')[1]));
    expect(o).toMatchObject({ symbol: 'EURONEXT:EDP', theme: 'dark', interval: 'D' });
  });
});
