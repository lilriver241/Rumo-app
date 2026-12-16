import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { AssetData, AssetSummary } from '@/lib/market';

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
      .catch((e: Error) => alive && setState({ data: null, error: e.message, loading: false }));
    return () => {
      alive = false;
    };
  }, [path, tick]);
  return { ...state, reload: () => setTick((x) => x + 1) };
}

export const useMarketIndex = () => useJson<{ updatedAt: string; assets: AssetSummary[] }>('index.json');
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
