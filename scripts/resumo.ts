// Escreve no registo do GitHub Actions um resumo dos ativos seguidos, para a tarefa semanal o ler.
import { readFileSync } from 'node:fs';
import { compareStrategies } from '../src/lib/bot';
import { AssetData, assetStats } from '../src/lib/market';
import { DEFAULT_COSTS } from '../src/lib/order';
import { closedCandles, RULES, ruleState, signals } from '../src/lib/strategy';

const FOLLOW = ['VWCE.DE', 'SXR8.DE', 'EDP.LS', 'AAPL', 'NVDA', 'BTC-EUR'];
const read = (f: string) => JSON.parse(readFileSync(`public/market/${f}`, 'utf8'));
const p = (v: number | null | undefined) => (v == null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`);
const day = (s: number) => new Date(s * 1000).toISOString().slice(0, 10);
const assets: AssetData[] = [];
for (const s of FOLLOW) {
  try {
    const a: AssetData = read(`${s}.json`);
    assets.push(a);
    const c = closedCandles(a);
    const last = c[c.length - 1];
    const at = (days: number) => c.findLast((k) => k[0] <= last[0] - days * 86400)?.[4];
    const ch = (days: number) => (at(days) ? (last[4] / at(days)! - 1) * 100 : null);
    const st = assetStats(c);
    const week = RULES.flatMap((r) => signals(c, r.id).filter((x) => x.time > last[0] - 7 * 86400).map((x) => `${r.label}: passou a ${x.side === 'entrada' ? 'dentro' : 'fora'} a ${day(x.time)}`));
    console.log(`RESUMO ${a.name} (${s}) | fecho ${last[4]} ${a.currency} de ${day(last[0])} | 7 dias ${p(ch(7))} | 30 dias ${p(ch(30))} | 1 ano ${p(st.change1y)} | RSI ${st.rsi14?.toFixed(0) ?? '—'} | ${RULES.map((r) => `${r.label} ${ruleState(c, r.id).at(-1) ? 'dentro' : 'fora'}`).join(', ')} | mudou esta semana: ${week.join('; ') || 'nada'}`);
  } catch (e) {
    console.log(`RESUMO ${s} | sem dados: ${(e as Error).message}`);
  }
}
try {
  const rows = compareStrategies(assets.map((a) => a.symbol), 5000, DEFAULT_COSTS, assets, read('fx.json').usdPerEur, new Date().toISOString().slice(0, 10));
  for (const r of rows) console.log(`ESTRATEGIA ${r.strategy} | 3 anos ${p(r.long)} | 1 ano ${p(r.short)} | pior queda ${p(r.worst)} | ${r.trades} operações`);
} catch (e) {
  console.log(`ESTRATEGIA sem dados: ${(e as Error).message}`);
}
