// Traduz os símbolos da lista (Yahoo) para os do TradingView.
const SUFFIX: Record<string, string> = { DE: 'XETR', AS: 'EURONEXT', LS: 'EURONEXT', PA: 'EURONEXT', MC: 'BME' };
const NYSE = ['JPM', 'V', 'BRK-B', 'KO', 'MCD', 'DIS', 'LLY', 'PFE'];
const SPECIAL: Record<string, string> = { '^STOXX50E': 'TVC:SX5E', '^GSPC': 'SP:SPX', '^NDX': 'NASDAQ:NDX', '^GDAXI': 'XETR:DAX', 'PSI20.LS': 'EURONEXT:PSI20' };

export function tvSymbol(symbol: string): string {
  if (SPECIAL[symbol]) return SPECIAL[symbol];
  const coin = /^([A-Z]+)-EUR$/.exec(symbol);
  if (coin) return `KRAKEN:${coin[1]}EUR`;
  const m = /^(.+)\.([A-Z]{2})$/.exec(symbol);
  if (m && SUFFIX[m[2]]) return `${SUFFIX[m[2]]}:${m[1]}`;
  return `${NYSE.includes(symbol) ? 'NYSE' : 'NASDAQ'}:${symbol.replace('-', '.')}`;
}

export const tvPage = (symbol: string) => `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSymbol(symbol))}`;
