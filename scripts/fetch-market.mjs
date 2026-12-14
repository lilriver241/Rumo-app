// Descarrega cotações diárias (5 anos) de cada ativo de data/watchlist.json
// e escreve public/market/*.json para a app ler do próprio site.
// Corre no GitHub Actions. Se um ativo falhar, reaproveita o ficheiro já publicado.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT = 'public/market';
const SITE = process.env.SITE_URL; // ex.: https://lilriver241.github.io/Rumo-app
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; rumo-app/1.0)' };

export const fileFor = (symbol) => symbol.replace(/[^A-Za-z0-9.-]/g, '_') + '.json';

async function fromYahoo(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5y&interval=1d&includePrePost=false`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const r = json?.chart?.result?.[0];
  if (!r?.timestamp) throw new Error('sem dados');
  const q = r.indicators.quote[0];
  const candles = [];
  r.timestamp.forEach((t, i) => {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if ([o, h, l, c].some((v) => v == null || !Number.isFinite(v))) return;
    const round = (v) => Math.round(v * 10000) / 10000;
    candles.push([t, round(o), round(h), round(l), round(c), q.volume?.[i] ?? 0]);
  });
  return { currency: r.meta.currency ?? '', exchange: r.meta.fullExchangeName ?? r.meta.exchangeName ?? '', candles };
}

async function previous(symbol) {
  if (!SITE) return null;
  try {
    const res = await fetch(`${SITE}/market/${fileFor(symbol)}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const list = JSON.parse(await readFile('data/watchlist.json', 'utf8'));
await mkdir(OUT, { recursive: true });
const index = [];
let ok = 0;
for (const a of list) {
  let data;
  try {
    data = { ...a, ...(await fromYahoo(a.symbol)), updatedAt: new Date().toISOString() };
    ok++;
  } catch (e) {
    console.warn(`${a.symbol}: ${e.message}; a usar a versão anterior`);
    data = await previous(a.symbol);
  }
  if (!data?.candles?.length) continue;
  await writeFile(`${OUT}/${fileFor(a.symbol)}`, JSON.stringify(data));
  const c = data.candles;
  const last = c[c.length - 1], prev = c[c.length - 2] ?? last;
  index.push({ symbol: a.symbol, name: a.name, kind: a.kind, currency: data.currency, file: fileFor(a.symbol), last: last[4], prevClose: prev[4], time: last[0], spark: c.slice(-30).map((k) => k[4]), updatedAt: data.updatedAt });
  await new Promise((r) => setTimeout(r, 300));
}
await writeFile(`${OUT}/index.json`, JSON.stringify({ updatedAt: new Date().toISOString(), assets: index }));
console.log(`cotações: ${ok}/${list.length} atualizadas, ${index.length} publicadas`);
