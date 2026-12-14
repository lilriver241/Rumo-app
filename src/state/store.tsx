import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { SAMPLE_TRANSACTIONS, Transaction } from '@/lib/budget';
import { MortgageInput } from '@/lib/credit';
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
}

export const EURIBOR_12M = { value: 3.298, asOf: 'dezembro de 2026', source: 'https://www.global-rates.com/pt/taxa-de-juros/euribor/historico/2026/?id=4' };

export const INITIAL_STATE: AppState = {
  name: 'Pedro',
  income: 2150,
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
    householdIncome: 2150,
    otherDebtMonthly: 0,
    young: true,
  },
  saved: 12_400,
  monthlySaving: 1350,
  savingsPlan: { initial: 2000, monthly: 300, years: 10 },
  products: DEFAULT_PRODUCTS,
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
