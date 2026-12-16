// Imposto sobre ganhos de investimento em Portugal, à taxa autónoma (regras confirmadas em dezembro de 2026).
// Simplificado: não trata o englobamento nem a obrigação de englobar no último escalão de IRS.
export const GAINS_TAX = 0.28;
export const DIVIDEND_TAX = 0.28;

/** Parte do ganho (ou da perda) que conta, conforme o tempo de detenção. Cripto com 365 dias ou mais fica de fora. */
export function taxableShare(kind: string, fromSec: number, toSec: number): number {
  const days = Math.floor((toSec - fromSec) / 86400);
  if (kind === 'Cripto') return days >= 365 ? 0 : 1;
  if (days <= 730) return 1;
  if (days < 5 * 365.25) return 0.9;
  if (days < 8 * 365.25) return 0.8;
  return 0.7;
}

/** Imposto por ano civil: as perdas só abatem aos ganhos do mesmo ano. */
export class TaxYear {
  total = 0;
  private year = 0;
  private net = 0;
  private paid = 0;
  constructor(private kind: string) {}
  /** Devolve o imposto a acrescentar (ou a devolver, se a perda abater a um ganho do mesmo ano). */
  sell(gain: number, fromSec: number, toSec: number): number {
    const y = new Date(toSec * 1000).getUTCFullYear();
    if (y !== this.year) {
      this.year = y;
      this.net = 0;
      this.paid = 0;
    }
    this.net += gain * taxableShare(this.kind, fromSec, toSec);
    const due = Math.max(0, this.net) * GAINS_TAX;
    const delta = due - this.paid;
    this.paid = due;
    this.total += delta;
    return delta;
  }
}
