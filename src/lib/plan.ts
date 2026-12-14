/**
 * Cruzamentos entre módulos: trajetória de poupança, plano de amortização,
 * amortizar ou investir, e metas.
 */
import { monthlyPayment } from './credit';
import { project, SavingsProduct } from './savings';

/** Saldo mês a mês, com juros líquidos opcionais (taxa anual líquida em %). */
export function savingsPath(start: number, monthly: number, months: number, netAnnualPct = 0): number[] {
  const r = (1 + netAnnualPct / 100) ** (1 / 12) - 1;
  const out = [start];
  let v = start;
  for (let i = 0; i < months; i++) {
    v = v * (1 + r) + monthly;
    out.push(v);
  }
  return out;
}

export interface AmortizationYear {
  year: number;
  interest: number;
  principal: number;
  balance: number;
}

/** Plano de amortização agregado por ano (método francês). */
export function amortizationByYear(loan: number, annualRatePct: number, months: number): AmortizationYear[] {
  const r = annualRatePct / 1200;
  const p = monthlyPayment(loan, annualRatePct, months);
  const out: AmortizationYear[] = [];
  let bal = loan;
  for (let m = 0; m < months; m++) {
    const y = Math.floor(m / 12);
    if (!out[y]) out[y] = { year: y + 1, interest: 0, principal: 0, balance: 0 };
    const int = bal * r;
    const cap = Math.min(bal, p - int);
    bal -= cap;
    out[y].interest += int;
    out[y].principal += cap;
    out[y].balance = Math.max(0, bal);
  }
  return out;
}

export interface AmortizeVsInvest {
  amortizeValue: number;
  investValue: number;
  commission: number;
  /** Rentabilidade bruta anual (%) a partir da qual investir compensa. */
  breakEvenGrossPct: number;
  interestSaved: number;
  newPayment: number;
  oldPayment: number;
}

/**
 * Compara usar `amount` hoje para amortizar o crédito (mantendo o prazo, baixa a prestação)
 * com investir esse valor no `product` durante `years`.
 * Amortizar equivale a um rendimento garantido igual à TAN, menos a comissão de amortização.
 */
export function amortizeVsInvest(params: {
  balance: number;
  annualRatePct: number;
  monthsLeft: number;
  amount: number;
  years: number;
  commissionPct: number;
  product: SavingsProduct;
}): AmortizeVsInvest {
  const { balance, annualRatePct, monthsLeft, amount, years, commissionPct, product } = params;
  const commission = (amount * commissionPct) / 100;
  const effective = Math.max(0, Math.min(balance, amount - commission));
  const oldPayment = monthlyPayment(balance, annualRatePct, monthsLeft);
  const newPayment = monthlyPayment(balance - effective, annualRatePct, monthsLeft);
  const interestSaved = (oldPayment - newPayment) * monthsLeft - effective;
  const amortizeValue = effective * (1 + annualRatePct / 1200) ** (years * 12);
  const invest = (g: number) => project({ ...product, grossReturnPct: g }, { initial: amount, monthly: 0, years }).netValue;
  const investValue = invest(product.grossReturnPct);
  let lo = -5;
  let hi = 30;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (invest(mid) < amortizeValue) lo = mid;
    else hi = mid;
  }
  return { amortizeValue, investValue, commission, breakEvenGrossPct: (lo + hi) / 2, interestSaved, newPayment, oldPayment };
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  monthly: number;
}

export interface GoalStatus extends Goal {
  progressPct: number;
  months: number;
}

export function goalStatus(g: Goal): GoalStatus {
  const left = g.target - g.saved;
  const months = left <= 0 ? 0 : g.monthly > 0 ? Math.ceil(left / g.monthly) : Infinity;
  return { ...g, progressPct: g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 100, months };
}

/** Quanto sobra do orçamento depois de alimentar todas as metas. */
export function freeCashAfterGoals(income: number, spent: number, goals: Goal[]): number {
  return income - spent - goals.reduce((a, g) => a + (g.saved < g.target ? g.monthly : 0), 0);
}
