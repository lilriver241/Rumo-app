const nf = (d: number) =>
  new Intl.NumberFormat('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });

export const eur = (v: number, decimals = 0) => `${nf(decimals).format(v)} €`;
export const pct = (v: number, decimals = 1) => `${nf(decimals).format(v)}%`;

export function monthYearFromNow(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
}
