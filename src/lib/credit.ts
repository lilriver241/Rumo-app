/**
 * Cálculos de crédito habitação para Portugal.
 * Regras de 2026: IMT de habitação própria e permanente (Continente),
 * Imposto do Selo (0,8% na compra, 0,6% no crédito a mais de 5 anos)
 * e isenção jovem (até 35 anos) até 330 539 €.
 * Valores informativos: não substituem a FINE do banco.
 */

/** Escalões de IMT 2026, habitação própria e permanente, Continente. [limite superior, taxa marginal] */
export const IMT_BRACKETS_2026: ReadonlyArray<readonly [number, number]> = [
  [106_346, 0],
  [145_470, 0.02],
  [198_347, 0.05],
  [330_539, 0.07],
  [660_982, 0.08],
];
export const IMT_FLAT_6_LIMIT = 1_150_853; // até aqui: 6% sobre o total; acima: 7,5%
export const YOUTH_FULL_EXEMPTION = 330_539;
export const YOUTH_PARTIAL_LIMIT = 660_982;

export const STAMP_PURCHASE = 0.008;
export const STAMP_LOAN = 0.006;
/** Referência da medida macroprudencial do Banco de Portugal para a taxa de esforço. */
export const DSTI_LIMIT = 50;

/** Prestação mensal constante (método francês). `annualRatePct` em %, `months` em meses. */
export function monthlyPayment(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 1200;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}

/** IMT a pagar na compra de habitação própria e permanente. */
export function imt(price: number, youngExemption = false): number {
  if (price <= 0) return 0;
  if (youngExemption) {
    if (price <= YOUTH_FULL_EXEMPTION) return 0;
    if (price <= YOUTH_PARTIAL_LIMIT) return 0.08 * (price - YOUTH_FULL_EXEMPTION);
  }
  if (price > IMT_FLAT_6_LIMIT) return price * 0.075;
  if (price > YOUTH_PARTIAL_LIMIT) return price * 0.06;
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of IMT_BRACKETS_2026) {
    if (price > lower) tax += (Math.min(price, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/** Imposto do Selo sobre a compra (verba 1.1). A isenção jovem aplica-se até 330 539 €. */
export function stampDutyPurchase(price: number, youngExemption = false): number {
  if (youngExemption && price <= YOUTH_FULL_EXEMPTION) return 0;
  return price * STAMP_PURCHASE;
}

/**
 * TAEG: taxa anual efetiva que iguala o valor recebido (capital menos custos iniciais)
 * ao valor atual das prestações (incluindo seguros). Resolvida por bisseção.
 */
export function apr(principal: number, upfrontCosts: number, monthlyOutflow: number, months: number): number {
  const net = principal - upfrontCosts;
  if (net <= 0 || months <= 0 || monthlyOutflow <= 0) return 0;
  const pv = (m: number) => (m === 0 ? monthlyOutflow * months : (monthlyOutflow * (1 - (1 + m) ** -months)) / m);
  if (pv(0) <= net) return 0;
  let lo = 0;
  let hi = 0.1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > net) lo = mid;
    else hi = mid;
  }
  return ((1 + (lo + hi) / 2) ** 12 - 1) * 100;
}

/** Taxa de esforço em %: encargos mensais com crédito sobre rendimento líquido. */
export function debtServiceRatio(monthlyDebt: number, netIncome: number): number {
  return netIncome > 0 ? (monthlyDebt / netIncome) * 100 : 0;
}

export type RateType = 'variable' | 'fixed';

export interface MortgageInput {
  price: number;
  financingPct: number;
  years: number;
  rateType: RateType;
  /** Euribor (variável) ou TAN fixa, em %. */
  baseRate: number;
  /** Spread em % (só na taxa variável). */
  spread: number;
  insuranceMonthly: number;
  bankFees: number;
  /** Escritura, registos e outros custos de compra (estimativa). */
  deedCosts: number;
  householdIncome: number;
  otherDebtMonthly: number;
  young: boolean;
}

export interface MortgageResult {
  loan: number;
  months: number;
  nominalRate: number;
  payment: number;
  paymentWithInsurance: number;
  scenarios: { delta: number; payment: number }[];
  apr: number;
  totalCost: number;
  dsti: number;
  cashNeeded: { label: string; value: number; note?: string }[];
  cashTotal: number;
}

export function simulateMortgage(i: MortgageInput): MortgageResult {
  const loan = (i.price * i.financingPct) / 100;
  const months = Math.round(i.years * 12);
  const nominalRate = i.rateType === 'fixed' ? i.baseRate : i.baseRate + i.spread;
  const payment = monthlyPayment(loan, nominalRate, months);
  const paymentWithInsurance = payment + i.insuranceMonthly;
  const loanStamp = loan * STAMP_LOAN;
  const upfront = i.bankFees + loanStamp;
  const scenarios =
    i.rateType === 'variable'
      ? [-1, 0, 1].map((delta) => ({ delta, payment: monthlyPayment(loan, Math.max(0, nominalRate + delta), months) }))
      : [];
  const imtValue = imt(i.price, i.young);
  const stampBuy = stampDutyPurchase(i.price, i.young);
  const cashNeeded = [
    { label: `Entrada (${Math.round(100 - i.financingPct)}%)`, value: i.price - loan },
    { label: 'IMT', value: imtValue, note: i.young && imtValue === 0 ? 'isento' : undefined },
    { label: 'Imposto do Selo na compra (0,8%)', value: stampBuy, note: stampBuy === 0 ? 'isento' : undefined },
    { label: 'Imposto do Selo no crédito (0,6%)', value: loanStamp },
    { label: 'Comissões do banco', value: i.bankFees },
    { label: 'Escritura e registos (estimativa)', value: i.deedCosts },
  ];
  return {
    loan,
    months,
    nominalRate,
    payment,
    paymentWithInsurance,
    scenarios,
    apr: apr(loan, upfront, paymentWithInsurance, months),
    totalCost: paymentWithInsurance * months + upfront,
    dsti: debtServiceRatio(paymentWithInsurance + i.otherDebtMonthly, i.householdIncome),
    cashNeeded,
    cashTotal: cashNeeded.reduce((a, c) => a + c.value, 0),
  };
}

/** Meses até juntar `target`, partindo de `saved` e poupando `monthly` por mês. `Infinity` se nunca. */
export function monthsToGoal(target: number, saved: number, monthly: number): number {
  const left = target - saved;
  if (left <= 0) return 0;
  if (monthly <= 0) return Infinity;
  return Math.ceil(left / monthly);
}
