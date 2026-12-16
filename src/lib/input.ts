// Datas e números no formato português.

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
