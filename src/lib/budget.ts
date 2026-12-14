/** Orçamento: categorização por palavras-chave e importação de extratos CSV. */

export interface Transaction {
  date: string; // AAAA-MM-DD
  description: string;
  amount: number; // negativo = despesa
  /** Categoria escolhida à mão; sem ela, deduz-se da descrição. */
  category?: string;
}

export interface Category {
  name: string;
  budget: number;
  keywords: string[];
}

export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Habitação', budget: 650, keywords: ['renda', 'condominio', 'condomínio', 'prestação casa'] },
  { name: 'Supermercado', budget: 320, keywords: ['continente', 'pingo', 'lidl', 'mercadona', 'auchan', 'minipreço', 'aldi', 'intermarché'] },
  { name: 'Contas da casa', budget: 140, keywords: ['edp', 'água', 'agua', 'meo', 'nos ', 'vodafone', 'endesa', 'goldenergy', 'digi'] },
  { name: 'Transportes', budget: 110, keywords: ['navegante', 'galp', 'bp ', 'repsol', 'uber ', 'bolt', 'cp ', 'metro', 'via verde'] },
  { name: 'Restaurantes', budget: 120, keywords: ['restaurante', 'glovo', 'uber eats', 'café', 'cafe', 'tasca', 'pizza'] },
  { name: 'Lazer e subscrições', budget: 70, keywords: ['netflix', 'spotify', 'cinema', 'ginásio', 'ginasio', 'fnac', 'hbo', 'disney'] },
  { name: 'Saúde', budget: 40, keywords: ['farmácia', 'farmacia', 'clínica', 'clinica', 'cuf', 'hospital'] },
  { name: 'Outros', budget: 150, keywords: [] },
];

export const SAMPLE_TRANSACTIONS: Transaction[] = [
  ['2026-12-01', 'Renda dezembro', -650],
  ['2026-12-02', 'Continente Telheiras', -64.3],
  ['2026-12-02', 'Passe Navegante', -40],
  ['2026-12-03', 'EDP Comercial', -58.9],
  ['2026-12-04', 'Netflix', -13.99],
  ['2026-12-05', 'Glovo', -21.5],
  ['2026-12-06', 'Lidl Benfica', -38.75],
  ['2026-12-07', 'Farmácia Central', -17.2],
  ['2026-12-08', 'MEO fibra', -42],
  ['2026-12-09', 'Restaurante O Galito', -46],
  ['2026-12-10', 'Galp combustível', -55],
  ['2026-12-11', 'Pingo Doce', -49.6],
  ['2026-12-12', 'Ginásio mensalidade', -32],
  ['2026-12-13', 'Fnac presentes', -89.9],
  ['2026-12-13', 'Mercadona', -71.2],
].map(([date, description, amount]) => ({ date, description, amount }) as Transaction);

export function categorize(description: string, categories: Category[] = DEFAULT_CATEGORIES): string {
  const text = ` ${description.toLowerCase()} `;
  for (const c of categories) if (c.keywords.some((k) => text.includes(k))) return c.name;
  return 'Outros';
}

export function categoryOf(t: Transaction, categories: Category[] = DEFAULT_CATEGORIES): string {
  return t.category && categories.some((c) => c.name === t.category) ? t.category : categorize(t.description, categories);
}

/** Data de hoje (local) em AAAA-MM-DD. */
export function todayIso(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Converte "1.234,56", "-12,30" ou "12.30" em número. */
export function parseAmount(raw: string): number {
  let s = raw.trim().replace(/\s|€/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return Number.parseFloat(s);
}

/** Aceita DD/MM/AAAA, DD-MM-AAAA ou AAAA-MM-DD. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

/** Lê um extrato CSV com colunas data;descrição;valor (separador ; ou tab). Ignora linhas inválidas. */
export function parseStatementCsv(text: string): Transaction[] {
  const out: Transaction[] = [];
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split(/[;\t]/);
    if (cols.length < 3) continue;
    const date = parseDate(cols[0]);
    const amount = parseAmount(cols[2]);
    if (date && Number.isFinite(amount)) out.push({ date, description: cols[1].trim(), amount });
  }
  return out;
}

export interface BudgetSummary {
  income: number;
  spent: number;
  saved: number;
  savingsRatePct: number;
  planned: number;
  byCategory: { name: string; budget: number; spent: number }[];
}

export function summarize(income: number, txs: Transaction[], categories: Category[] = DEFAULT_CATEGORIES): BudgetSummary {
  const sums = new Map<string, number>();
  let spent = 0;
  for (const t of txs) {
    if (t.amount >= 0) continue;
    const c = categoryOf(t, categories);
    sums.set(c, (sums.get(c) ?? 0) - t.amount);
    spent -= t.amount;
  }
  const saved = income - spent;
  return {
    income,
    spent,
    saved,
    savingsRatePct: income > 0 ? (saved / income) * 100 : 0,
    planned: categories.reduce((a, c) => a + c.budget, 0),
    byCategory: categories.map((c) => ({ name: c.name, budget: c.budget, spent: sums.get(c.name) ?? 0 })),
  };
}
