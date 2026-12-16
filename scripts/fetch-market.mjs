// Descarrega cotações diárias (5 anos) de cada ativo de data/watchlist.json
// e escreve public/market/*.json para a app ler do próprio site.
// Corre no GitHub Actions. Se um ativo falhar, reaproveita o ficheiro já publicado.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT = 'public/market';
const SITE = process.env.SITE_URL; // ex.: https://lilriver241.github.io/Rumo-app
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; rumo-app/1.0)' };

export const fileFor = (symbol) => symbol.replace(/[^A-Za-z0-9.-]/g, '_') + '.json';

async function fromYahoo(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5y&interval=1d&includePrePost=false&events=div%2Csplit`;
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
    // há dias em que a abertura ou o fecho ficam fora do mínimo/máximo indicado
    const k = [t, round(o), round(Math.max(o, h, l, c)), round(Math.min(o, h, l, c)), round(c), q.volume?.[i] ?? 0];
    // a vela do dia pode vir repetida: fica a mais recente
    if (candles.length && Math.floor(candles.at(-1)[0] / 86400) === Math.floor(t / 86400)) candles.pop();
    candles.push(k);
  });
  // para perceber falhas da fonte: últimas linhas tal como chegam
  const tail = r.timestamp.slice(-3).map((t, j) => {
    const i = r.timestamp.length - Math.min(3, r.timestamp.length) + j;
    return `${new Date(t * 1000).toISOString().slice(0, 16)} A${q.open[i]} M${q.high[i]} m${q.low[i]} F${q.close[i]}`;
  });
  const m = r.meta;
  console.log(`${symbol} fonte: ${tail.join(' | ')} || atual ${m.regularMarketPrice} a ${new Date((m.regularMarketTime ?? 0) * 1000).toISOString().slice(0, 16)}, máx ${m.regularMarketDayHigh}, mín ${m.regularMarketDayLow}, splits ${JSON.stringify(Object.values(r.events?.splits ?? {}).map((x) => [new Date(x.date * 1000).toISOString().slice(0, 10), x.splitRatio]))}`);
  const dividends = Object.values(r.events?.dividends ?? {}).map((d) => [d.date, d.amount]).sort((a, b) => a[0] - b[0]);
  // o dia só conta para os sinais depois de a sessão fechar
  const session = r.meta.currentTradingPeriod?.regular;
  const now = Date.now() / 1000;
  const lastClosed = session && candles.length ? now >= session.end || candles.at(-1)[0] < session.start : undefined;
  return { currency: r.meta.currency ?? '', exchange: r.meta.fullExchangeName ?? r.meta.exchangeName ?? '', candles, dividends, lastClosed };
}

/** Problemas que tornariam os números enganadores. Fica no registo do GitHub Actions. */
function check(symbol, kind, c) {
  const out = [];
  if (c.length < 300) out.push(`só ${c.length} dias`);
  const age = (Date.now() / 1000 - c.at(-1)[0]) / 86400;
  if (age > 5) out.push(`último preço com ${age.toFixed(0)} dias`);
  for (let i = 1; i < c.length; i++) {
    const day = new Date(c[i][0] * 1000).toISOString().slice(0, 10);
    const gap = (c[i][0] - c[i - 1][0]) / 86400;
    const move = c[i][4] / c[i - 1][4] - 1;
    if (gap > 7) out.push(`${gap.toFixed(0)} dias sem preços até ${day}`);
    if (Math.abs(move) > (kind === 'Cripto' ? 0.35 : 0.25)) out.push(`variação de ${(move * 100).toFixed(0)}% a ${day} (${c.slice(Math.max(0, i - 3), i + 3).map((k) => k[4]).join(', ')})`);
    if (c[i][3] > Math.min(c[i][1], c[i][4]) + 1e-6 || c[i][2] < Math.max(c[i][1], c[i][4]) - 1e-6) out.push(`vela incoerente a ${day}`);
  }
  console.log(`${symbol}: ${c.length} dias, ${new Date(c[0][0] * 1000).toISOString().slice(0, 10)} a ${new Date(c.at(-1)[0] * 1000).toISOString().slice(0, 16)}, fecho ${c.at(-1)[4]}${out.length ? ` | ATENÇÃO: ${out.slice(0, 6).join('; ')}` : ''}`);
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
    check(a.symbol, a.kind, data.candles);
    console.log(`  dividendos: ${data.dividends.length}, última sessão fechada: ${data.lastClosed}`);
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
// câmbio: quantos dólares vale 1 euro, para somar tudo em euros
let fx;
try {
  const d = await fromYahoo('EURUSD=X');
  fx = { updatedAt: new Date().toISOString(), usdPerEur: d.candles.map((k) => [k[0], k[4]]) };
  check('EURUSD', 'Câmbio', d.candles);
} catch (e) {
  console.warn(`câmbio: ${e.message}; a usar a versão anterior`);
  try {
    fx = await (await fetch(`${SITE}/market/fx.json`)).json();
  } catch {}
}
if (fx) await writeFile(`${OUT}/fx.json`, JSON.stringify(fx));
await writeFile(`${OUT}/index.json`, JSON.stringify({ updatedAt: new Date().toISOString(), assets: index }));
console.log(`cotações: ${ok}/${list.length} atualizadas, ${index.length} publicadas`);
