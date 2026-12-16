import { todayIso } from '@/lib/input';
import { eur, signedPct } from '@/lib/format';
import { eurReport, OperationMode, positions } from '@/lib/portfolio';
import { useFx, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';

/** Resumo dos investimentos da pessoa, para a IA ligar as respostas à carteira. */
export function useUserContext(): () => string {
  const { state } = useStore();
  const { data: index } = useMarketIndex();
  const { data: fx } = useFx();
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
    return [describe('real', 'Carteira real (registada à mão)'), describe('simulada', 'Carteira simulada, sem dinheiro real')].join('\n');
  };
}
