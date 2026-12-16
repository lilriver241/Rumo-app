import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { Category, DEFAULT_CATEGORIES, SAMPLE_TRANSACTIONS, Transaction } from '@/lib/budget';
import { MortgageInput } from '@/lib/credit';
import { DEFAULT_COSTS, OrderCosts } from '@/lib/order';
import { Goal } from '@/lib/plan';
import { Operation } from '@/lib/portfolio';
import { ProfilePatch } from '@/lib/profile';
import { DEFAULT_PRODUCTS, SavingsPlan, SavingsProduct } from '@/lib/savings';
import { RuleId } from '@/lib/strategy';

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
  /** Orçamento mensal por categoria (€). */
  categoryBudgets: Record<string, number>;
  /** Regra usada nos sinais e no teste com o histórico. */
  rule: RuleId;
  /** Custo de cada compra ou venda no teste (%). */
  tradeCostPct: number;
  /** Operações que a pessoa registou (a app não envia ordens). */
  operations: Operation[];
  /** Dinheiro fictício com que começa a carteira simulada (€). */
  simCash: number;
  /** Custos da corretora usados no simulador. */
  orderCosts: OrderCosts;
  /** Quando guardou a última cópia de segurança. */
  lastBackup: string | null;
  /** O que decidiu em cada sinal. */
  signalDecisions: Record<string, 'segui' | 'ignorei'>;
  /** Já passou pelas boas-vindas. */
  onboarded: boolean;
  /** Está a ver os dados de exemplo. */
  sample: boolean;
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
  categoryBudgets: Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.name, c.budget])),
  rule: 'cruzamento',
  tradeCostPct: 0.2,
  operations: [],
  simCash: 10_000,
  orderCosts: DEFAULT_COSTS,
  lastBackup: null,
  signalDecisions: {},
  onboarded: false,
  sample: true,
};

const KEY = 'rumo:v1';

/** Recomeçar as perguntas não pode apagar a carteira nem as escolhas de investimento. */
const keepInvestments = (s: AppState): Partial<AppState> => ({ rule: s.rule, tradeCostPct: s.tradeCostPct, operations: s.operations, signalDecisions: s.signalDecisions, simCash: s.simCash, orderCosts: s.orderCosts, lastBackup: s.lastBackup });

interface Ctx {
  state: AppState;
  loaded: boolean;
  update: (patch: Partial<AppState>) => void;
  /** Aplica as respostas das boas-vindas sobre o estado inicial. */
  start: (profile: ProfilePatch) => void;
  /** Mostra a app com os dados de exemplo. */
  showSample: () => void;
  /** Volta às boas-vindas (apaga orçamento, metas e casa; mantém a carteira). */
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
      loaded,
      update: (patch) => setState((s) => ({ ...s, ...patch })),
      start: (p) => setState((s) => ({ ...INITIAL_STATE, ...keepInvestments(s), ...p, mortgage: { ...INITIAL_STATE.mortgage, ...p.mortgage } })),
      showSample: () => setState((s) => ({ ...INITIAL_STATE, ...keepInvestments(s), onboarded: true, sample: true })),
      reset: () => setState((s) => ({ ...INITIAL_STATE, ...keepInvestments(s) })),
    }),
    [state, loaded],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore fora do StoreProvider');
  return ctx;
}

/** Categorias com o orçamento que a pessoa definiu. */
export function useCategories(): Category[] {
  const { state } = useStore();
  return DEFAULT_CATEGORIES.map((c) => ({ ...c, budget: state.categoryBudgets?.[c.name] ?? c.budget }));
}
