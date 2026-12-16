import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { migrateV1 } from '@/lib/backup';
import { Bot } from '@/lib/bot';
import { DEFAULT_COSTS, OrderCosts } from '@/lib/order';
import { Operation, OperationMode } from '@/lib/portfolio';
import { RuleId } from '@/lib/strategy';

/** Estado local, guardado só no dispositivo (AsyncStorage). Não há servidor nem contas. */
export interface AppState {
  /** Conta que está a ser vista: a simulada ou o registo do que fez na corretora. */
  account: OperationMode;
  favorites: string[];
  /** Regra usada nos sinais e no teste com o histórico. */
  rule: RuleId;
  /** Custo de cada compra ou venda no teste das regras (%). */
  tradeCostPct: number;
  /** Operações registadas ou simuladas (a app não envia ordens). */
  operations: Operation[];
  /** Bots simulados, cada um com o seu dinheiro fictício. */
  bots: Bot[];
  /** Dinheiro fictício com que começa a conta de treino (€). */
  simCash: number;
  /** Custos da corretora usados no simulador. */
  orderCosts: OrderCosts;
  /** Quando guardou a última cópia de segurança. */
  lastBackup: string | null;
  /** Mostra também a parte técnica: regras, velas, TradingView, custos ao pormenor. Desligado, fica só o essencial. */
  advanced: boolean;
  /** O que decidiu em cada sinal. */
  signalDecisions: Record<string, 'segui' | 'ignorei'>;
}

export const INITIAL_STATE: AppState = {
  account: 'simulada',
  favorites: ['VWCE.DE', 'SXR8.DE', 'EDP.LS', 'AAPL', 'NVDA', 'BTC-EUR'],
  rule: 'cruzamento',
  tradeCostPct: 0.2,
  operations: [],
  bots: [],
  simCash: 10_000,
  orderCosts: DEFAULT_COSTS,
  lastBackup: null,
  advanced: false,
  signalDecisions: {},
};

const KEY = 'rumo:v2';
/** Versão com orçamento, casa e metas. Nunca se escreve aqui: só se lê uma vez, ou apaga-se a pedido. */
const OLD_KEY = 'rumo:v1';

export const hasOldData = async () => (await AsyncStorage.getItem(OLD_KEY)) != null;
export const deleteOldData = () => AsyncStorage.removeItem(OLD_KEY);

interface Ctx {
  state: AppState;
  loaded: boolean;
  update: (patch: Partial<AppState>) => void;
}

const StoreContext = createContext<Ctx | null>(null);

async function load(): Promise<AppState> {
  const now = await AsyncStorage.getItem(KEY);
  if (now) return { ...INITIAL_STATE, ...JSON.parse(now) };
  const old = await AsyncStorage.getItem(OLD_KEY);
  return old ? migrateV1(JSON.parse(old), INITIAL_STATE) : INITIAL_STATE;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    load()
      .then(setState)
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, loaded]);

  const value = useMemo<Ctx>(() => ({ state, loaded, update: (patch) => setState((s) => ({ ...s, ...patch })) }), [state, loaded]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore fora do StoreProvider');
  return ctx;
}
