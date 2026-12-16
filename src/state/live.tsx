import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as Phase } from 'react-native';
import { isCrypto, isUs, parseFinnhub, parseKraken, Quotes, toFinnhub, toKraken } from '@/lib/live';
import { AssetSummary } from '@/lib/market';
import { useLiveKey } from '@/state/secrets';

export type LinkState = 'desligado' | 'a ligar' | 'ligado';
type Live = { quotes: Quotes; crypto: LinkState; us: LinkState };
const LiveContext = createContext<Live>({ quotes: {}, crypto: 'desligado', us: 'desligado' });
export const useLive = () => useContext(LiveContext);

/** Ligação que se refaz sozinha, com esperas cada vez maiores. */
function keepOpen(url: string, onOpen: (ws: WebSocket) => void, onMessage: (raw: string) => void, onState: (s: LinkState) => void): () => void {
  let ws: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let wait = 2000;
  let stopped = false;
  const open = () => {
    onState('a ligar');
    const s = new WebSocket(url);
    ws = s;
    s.onopen = () => onOpen(s);
    s.onmessage = (e) => {
      if (stopped) return;
      wait = 2000;
      onState('ligado');
      onMessage(String(e.data));
    };
    s.onclose = () => {
      if (stopped) return;
      onState('a ligar');
      timer = setTimeout(open, wait);
      wait = Math.min(wait * 2, 60_000);
    };
  };
  open();
  return () => {
    stopped = true;
    clearTimeout(timer);
    ws?.close();
    onState('desligado');
  };
}

/** Cripto pela Kraken (pública, sem chave) e ações dos EUA pela Finnhub (chave gratuita da pessoa). Pausa quando a app não está à vista. */
export function LiveProvider({ assets, children }: { assets: AssetSummary[]; children: ReactNode }) {
  const { key } = useLiveKey();
  const [quotes, setQuotes] = useState<Quotes>({});
  const [crypto, setCrypto] = useState<LinkState>('desligado');
  const [us, setUs] = useState<LinkState>('desligado');
  const [visible, setVisible] = useState(true);
  const pending = useRef<Quotes>({});

  useEffect(() => {
    const sub = Phase.addEventListener('change', (s) => setVisible(s === 'active'));
    return () => sub.remove();
  }, []);
  // junta o que chega e atualiza o ecrã no máximo uma vez por segundo
  useEffect(() => {
    const id = setInterval(() => {
      if (!Object.keys(pending.current).length) return;
      const next = pending.current;
      pending.current = {};
      setQuotes((q) => ({ ...q, ...next }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const coins = assets.filter(isCrypto).map((a) => toKraken(a.symbol)).join('|');
  const stocks = assets.filter(isUs).map((a) => toFinnhub(a.symbol)).slice(0, 50).join('|');

  useEffect(() => {
    if (!visible || !coins) return;
    return keepOpen(
      'wss://ws.kraken.com/v2',
      (ws) => ws.send(JSON.stringify({ method: 'subscribe', params: { channel: 'ticker', symbol: coins.split('|') } })),
      (raw) => Object.assign(pending.current, parseKraken(raw, Date.now())),
      setCrypto,
    );
  }, [visible, coins]);

  useEffect(() => {
    if (!visible || !stocks || !key) return;
    return keepOpen(
      `wss://ws.finnhub.io?token=${encodeURIComponent(key)}`,
      (ws) => stocks.split('|').forEach((symbol) => ws.send(JSON.stringify({ type: 'subscribe', symbol }))),
      (raw) => Object.assign(pending.current, parseFinnhub(raw)),
      setUs,
    );
  }, [visible, stocks, key]);

  const value = useMemo(() => ({ quotes, crypto, us }), [quotes, crypto, us]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

/** Confirma a chave com um pedido simples antes de a guardar. */
export async function testLiveKey(key: string): Promise<'boa' | 'recusada' | 'sem ligação'> {
  try {
    const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${encodeURIComponent(key.trim())}`);
    if (r.status === 401 || r.status === 403) return 'recusada';
    return r.ok ? 'boa' : 'sem ligação';
  } catch {
    return 'sem ligação';
  }
}
