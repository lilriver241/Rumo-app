/**
 * Boas-vindas: transforma as respostas do primeiro uso no estado inicial da app,
 * sem dados de exemplo.
 */
import { MortgageInput } from './credit';
import { DEFAULT_CATEGORIES } from './budget';
import { Goal } from './plan';

export interface OnboardingAnswers {
  name: string;
  income: number;
  saved: number;
  monthlySaving: number;
  housePrice: number;
  young: boolean;
  otherDebtMonthly: number;
}

export interface ProfilePatch {
  name: string;
  income: number;
  saved: number;
  monthlySaving: number;
  idleCash: number;
  emergencyFund: number;
  transactions: [];
  goals: Goal[];
  mortgage: Partial<MortgageInput>;
  categoryBudgets: Record<string, number>;
  onboarded: true;
  sample: false;
}

export function profileFromAnswers(a: OnboardingAnswers): ProfilePatch {
  const spending = Math.max(0, a.income - a.monthlySaving - a.otherDebtMonthly);
  return {
    name: a.name.trim() || 'Olá',
    income: a.income,
    saved: a.saved,
    monthlySaving: a.monthlySaving,
    idleCash: 0,
    emergencyFund: 0,
    transactions: [],
    goals: [{ id: 'emergencia', name: 'Fundo de emergência (6 meses)', target: Math.round(spending * 6), saved: 0, monthly: 0 }],
    mortgage: {
      price: a.housePrice > 0 ? a.housePrice : 250_000,
      householdIncome: a.income,
      otherDebtMonthly: a.otherDebtMonthly,
      young: a.young,
    },
    categoryBudgets: suggestedBudgets(spending),
    onboarded: true,
    sample: false,
  };
}

/** Formata um número com espaço como separador de milhares e vírgula decimal (pt-PT). */
export function formatNumberInput(v: number): string {
  if (!Number.isFinite(v)) return '';
  const [int, dec] = String(Math.round(v * 1000) / 1000).split('.');
  const sign = int.startsWith('-') ? '-' : '';
  const digits = int.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return sign + digits + (dec ? `,${dec}` : '');
}

/** Lê o que a pessoa escreveu: aceita espaços, pontos de milhares e vírgula decimal. */
/** Formata enquanto se escreve: "230000" → "230 000", "1234,5" → "1 234,5". */
export function formatTyping(text: string): string {
  const neg = text.trim().startsWith('-');
  const clean = text.replace(/[^\d,.]/g, '').replace(/\./g, ',');
  const i = clean.indexOf(',');
  const int = (i === -1 ? clean : clean.slice(0, i)).replace(/,/g, '').replace(/^0+(?=\d)/, '');
  const dec = i === -1 ? null : clean.slice(i + 1).replace(/,/g, '').slice(0, 3);
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (neg ? '-' : '') + grouped + (dec === null ? '' : ',' + dec);
}

export function parseNumberInput(text: string): number {
  let s = text.replace(/[\s €%]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

/** Divide o que sobra para gastar pelas categorias, na proporção dos orçamentos de referência, arredondado a 10 €. */
export function suggestedBudgets(spending: number): Record<string, number> {
  const ref = DEFAULT_CATEGORIES.reduce((a, c) => a + c.budget, 0);
  return Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.name, spending > 0 ? Math.round(((c.budget / ref) * spending) / 10) * 10 : c.budget]));
}
