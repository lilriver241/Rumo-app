import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { SAMPLE_TRANSACTIONS, Transaction } from '@/lib/budget';
import { MortgageInput } from '@/lib/credit';
import { Goal } from '@/lib/plan';
import { DEFAULT_PRODUCTS, SavingsPlan, SavingsProduct } from '@/lib/savings';

/**
 * Estado local do MVP, guardado no dispositivo (AsyncStorage).
 * Sem servidor nesta fase: o Supabase entra quando houver contas de utilizador.
 */
export interface AppState {
  name: string;
  income: number;
  transactions: Transaction[];
  emergencyFund: number;
  idleCash: number;
  mortgage: MortgageInput;
  saved: number;
  monthlySaving: number;
  savingsPlan: SavingsPlan;
  products: SavingsProduct[];
  /** Metas além da casa (a meta da casa vem do simulador). */
  goals: Goal[];
  extra: { amount: number; years: number; commissionPct: number; productId: string };
}

export const EURIBOR_12M = { value: 3.298, asOf: 'dezembro de 2026', source: 'https://www.global-rates.com/pt/taxa-de-juros/euribor/historico/2026/?id=4' };

/** Euribor 12 meses, fecho de cada mês de 2026 (global-rates). */
export const EURIBOR_12M_2026 = [2.226, 2.222, 2.87, 2.848, 2.804, 2.728, 2.964, 3.003, 3.329, 3.306, 3.331, 3.298];

export const INITIAL_STATE: AppState = {
  name: 'Pedro',
  income: 2900,
  transactions: SAMPLE_TRANSACTIONS,
  emergencyFund: 3200,
  idleCash: 4100,
  mortgage: {
    price: 250_000,
    financingPct: 90,
    years: 35,
    rateType: 'variable',
    baseRate: 3.3,
    spread: 0.85,
    insuranceMonthly: 38,
    bankFees: 750,
    deedCosts: 1200,
    householdIncome: 2900,
    otherDebtMonthly: 0,
    young: true,
  },
  saved: 12_400,
  monthlySaving: 1100,
  savingsPlan: { initial: 2000, monthly: 300, years: 10 },
  products: DEFAULT_PRODUCTS,
  goals: [
    { id: 'emergencia', name: 'Fundo de emergência (6 meses)', target: 7800, saved: 3200, monthly: 200 },
    { id: 'viagem', name: 'Viagem ao Japão', target: 3000, saved: 600, monthly: 100 },
  ],
  extra: { amount: 10_000, years: 10, commissionPct: 0.5, productId: 'etf' },
};

const KEY = 'rumo:v1';

interface Ctx {
  state: AppState;
  update: (patch: Partial<AppState>) => void;
  reset: () => void;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...INITIAL_STATE, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, loaded]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      update: (patch) => setState((s) => ({ ...s, ...patch })),
      reset: () => setState(INITIAL_STATE),
    }),
    [state],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore fora do StoreProvider');
  return ctx;
}
