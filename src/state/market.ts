import Constants from 'expo-constants';
import { createContext, createElement, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { withQuote } from '@/lib/live';
import { AssetData, AssetSummary } from '@/lib/market';
import { LiveProvider, useLive } from '@/state/live';

// As cotações são publicadas pelo GitHub Actions em <site>/market/*.json
const base = (): string => {
  const b = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
  if (typeof window !== 'undefined' && window.location) return `${window.location.origin}${b}`;
  return `https://lilriver241.github.io/Rumo-app`;
};

type Loadable<T> = { data: T | null; error: string | null; loading: boolean };

function useJson<T>(path: string | null): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null, loading: !!path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetch(`${base()}/market/${path}?v=${Math.floor(Date.now() / 600000)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: T) => alive && setState({ data, error: null, loading: false }))
      .catch((e: Error) => alive && setState((s) => ({ data: s.data, error: e.message, loading: false })));
    return () => {
      alive = false;
    };
  }, [path, tick]);
  return { ...state, reload: () => setTick((x) => x + 1) };
}

type Index = { updatedAt: string; assets: AssetSummary[] };
const IndexContext = createContext<(Loadable<Index> & { reload: () => void }) | null>(null);

/** Uma só lista de cotações para a app toda, recarregada de 10 em 10 minutos e com os preços ao vivo por cima. */
export function MarketProvider({ children }: { children: ReactNode }) {
  const index = useJson<Index>('index.json');
  const { reload } = index;
  useEffect(() => {
    const id = setInterval(reload, 600_000);
    return () => clearInterval(id);
    // reload só mexe num contador: pode ficar a primeira versão
  }, []);
  return createElement(IndexContext.Provider, { value: index }, createElement(LiveProvider, { assets: index.data?.assets ?? [], children }));
}

export function useMarketIndex() {
  const index = useContext(IndexContext);
  if (!index) throw new Error('useMarketIndex fora do MarketProvider');
  const { quotes } = useLive();
  const data = useMemo(() => (index.data ? { ...index.data, assets: index.data.assets.map((a) => withQuote(a, quotes[a.symbol])) } : null), [index.data, quotes]);
  return { ...index, data };
}
/** Dólares por euro, dia a dia. */
export const useFx = () => useJson<{ usdPerEur: [number, number][] }>('fx.json');
export const useAsset = (file: string | null) => useJson<AssetData>(file);

/** Descarrega o histórico de todos os ativos da lista, para calcular os sinais. Um que falhe não bloqueia os outros. */
export function useAllAssets(files: string[]): { data: AssetData[] | null; failed: number } {
  const [state, setState] = useState<{ data: AssetData[] | null; failed: number }>({ data: null, failed: 0 });
  const key = files.join('|');
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const v = Math.floor(Date.now() / 600000);
    Promise.all(
      key.split('|').map((f) =>
        fetch(`${base()}/market/${f}?v=${v}`)
          .then((r) => (r.ok ? (r.json() as Promise<AssetData>) : null))
          .catch(() => null),
      ),
    ).then((all) => {
      const data = all.filter((a): a is AssetData => !!a?.candles?.length);
      if (alive) setState({ data, failed: all.length - data.length });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return state;
}
