const nf = (d: number) =>
  new Intl.NumberFormat('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });

export const eur = (v: number, decimals = 0) => `${nf(decimals).format(v)} €`;
export const pct = (v: number, decimals = 1) => `${nf(decimals).format(v)}%`;

export function monthYearFromNow(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
}

/** Preço na moeda do ativo (EUR, USD…), com casas decimais adequadas ao valor. */
export function money(v: number, currency: string): string {
  const d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 1 ? 2 : 4;
  try {
    return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: currency || 'EUR', minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  } catch {
    return `${nf(d).format(v)} ${currency}`;
  }
}

/** Valores de dinheiro (totais, comissões): sempre 2 casas decimais. */
export const cash = (v: number, currency: string) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: currency || 'EUR', useGrouping: true }).format(v);

/** Variação com sinal: +1,2% / −3,4% */
export const signedPct = (v: number | null, decimals = 2) => (v == null ? '—' : `${v >= 0 ? '+' : '−'}${nf(decimals).format(Math.abs(v))}%`);
