import { useMemo } from 'react';
import { Bot, BotRun, runBot } from '@/lib/bot';
import { useAllAssets, useFx, useMarketIndex } from '@/state/market';

/** Calcula os bots pedidos. Null enquanto faltarem cotações. */
export function useBotRuns(bots: Bot[]): Map<string, BotRun> | null {
  const { data: index } = useMarketIndex();
  const { data: fx, error: fxError } = useFx();
  const wanted = new Set(bots.flatMap((b) => b.symbols));
  const files = (index?.assets ?? []).filter((a) => wanted.has(a.symbol)).map((a) => a.file);
  const { data: assets } = useAllAssets(files);
  return useMemo(() => {
    if (!bots.length) return new Map();
    if (!assets || (!fx && !fxError)) return null;
    return new Map(bots.map((b) => [b.id, runBot(b, assets, fx?.usdPerEur ?? [])]));
  }, [bots, assets, fx, fxError]);
}
