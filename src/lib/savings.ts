/**
 * Comparador educativo de poupança e investimento.
 * As rentabilidades são hipóteses que o utilizador edita, nunca promessas,
 * e a comparação não é uma recomendação personalizada (ver regras da CMVM).
 */

export type TaxRule =
  /** Juros tributados todos os anos a 28% (depósitos, Certificados de Aforro). */
  | 'yearly28'
  /** Ganho tributado a 28% só no resgate ou venda (ex.: ETF de acumulação). */
  | 'exit28'
  /** PPR, simplificado: 8% sobre o ganho se resgatado após 8 anos, 21,6% antes. */
  | 'ppr';

export interface SavingsProduct {
  id: string;
  name: string;
  risk: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  liquidity: string;
  taxNote: string;
  taxRule: TaxRule;
  grossReturnPct: number;
  annualCostPct: number;
}

export const DEFAULT_PRODUCTS: SavingsProduct[] = [
  { id: 'dp', name: 'Depósito a prazo', risk: 1, liquidity: 'Baixa a média', taxNote: '28% sobre os juros, todos os anos', taxRule: 'yearly28', grossReturnPct: 2.2, annualCostPct: 0 },
  { id: 'ca', name: 'Certificados de Aforro', risk: 1, liquidity: 'Resgate após 3 meses', taxNote: '28% sobre os juros', taxRule: 'yearly28', grossReturnPct: 2.5, annualCostPct: 0 },
  { id: 'ppr', name: 'PPR conservador', risk: 3, liquidity: 'Penalizada fora das condições legais', taxNote: '8% se resgatado após 8 anos (simplificado)', taxRule: 'ppr', grossReturnPct: 3.5, annualCostPct: 1.2 },
  { id: 'etf', name: 'ETF global de ações (acumulação)', risk: 6, liquidity: 'Alta, mas o valor oscila', taxNote: '28% sobre o ganho, só na venda', taxRule: 'exit28', grossReturnPct: 6.5, annualCostPct: 0.2 },
];

export interface SavingsPlan {
  initial: number;
  monthly: number;
  years: number;
}

export interface Projection {
  id: string;
  name: string;
  invested: number;
  netValue: number;
}

const monthlyRate = (annualPct: number) => (1 + annualPct / 100) ** (1 / 12) - 1;

/** Valor líquido no fim do prazo, depois de custos e impostos. */
export function project(product: SavingsProduct, plan: SavingsPlan): Projection {
  const months = Math.round(plan.years * 12);
  const invested = plan.initial + plan.monthly * months;
  let value = plan.initial;
  if (product.taxRule === 'yearly28') {
    const m = monthlyRate((product.grossReturnPct - product.annualCostPct) * (1 - 0.28));
    for (let i = 0; i < months; i++) value = value * (1 + m) + plan.monthly;
  } else {
    const m = monthlyRate(product.grossReturnPct - product.annualCostPct);
    for (let i = 0; i < months; i++) value = value * (1 + m) + plan.monthly;
    const gain = Math.max(0, value - invested);
    const rate = product.taxRule === 'ppr' ? (plan.years >= 8 ? 0.08 : 0.216) : 0.28;
    value -= gain * rate;
  }
  return { id: product.id, name: product.name, invested, netValue: value };
}
