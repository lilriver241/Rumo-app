import { describeBot } from '@/lib/bot';
import { eur, signedPct } from '@/lib/format';
import { todayIso } from '@/lib/input';
import { eurReport, OperationMode, positions } from '@/lib/portfolio';
import { useBotRuns } from '@/state/bots';
import { useFx, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';

/** Resumo dos investimentos da pessoa, para a IA ligar as respostas à carteira e aos bots. */
export function useUserContext(): () => string {
  const { state } = useStore();
  const { data: index } = useMarketIndex();
  const { data: fx } = useFx();
  const runs = useBotRuns(state.bots);
  return () => {
    const prices = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.last]));
    const kinds = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.kind]));
    const describe = (mode: OperationMode, title: string) => {
      const ops = state.operations.filter((o) => o.mode === mode);
      if (!ops.length) return `${title}: sem operações.`;
      const r = eurReport(ops, prices, kinds, fx?.usdPerEur ?? [], todayIso());
      const open = positions(ops).list.filter((p) => p.quantity > 0);
      const lines = open.map((p) => `- ${p.name} (${p.symbol}): ${+p.quantity.toFixed(6)} a ${p.avgPrice.toFixed(2)} ${p.currency} em média${prices[p.symbol] ? `, agora ${signedPct((prices[p.symbol] / p.avgPrice - 1) * 100, 1)}` : ''}`);
      return [`${title}: vale ${eur(r.value)}, ganho ${eur(r.gain)} antes de imposto.`, ...lines].join('\n');
    };
    const favorites = (index?.assets ?? []).filter((a) => state.favorites.includes(a.symbol)).map((a) => `${a.name} ${a.last} ${a.currency} (${a.prevClose ? signedPct((a.last / a.prevClose - 1) * 100, 1) : '—'} na última sessão)`);
    const bots = state.bots.map((b) => (runs?.get(b.id) ? describeBot(b, runs.get(b.id)!) : `Bot "${b.name}": resultado ainda por calcular.`));
    return [describe('real', 'Carteira real (registada à mão)'), describe('simulada', 'Carteira simulada, sem dinheiro real'), ...(bots.length ? bots : ['Sem bots.']), `Favoritos: ${favorites.join('; ') || 'nenhum'}.`].join('\n');
  };
}
