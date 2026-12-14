/**
 * Pontuação simples de saúde financeira (0 a 100), para orientar, não para classificar crédito.
 * Pesa taxa de poupança, fundo de emergência, taxa de esforço e dinheiro parado.
 */
export interface HealthInput {
  savingsRatePct: number;
  emergencyMonths: number;
  dstiPct: number;
  idleCash: number;
}

export function healthScore(i: HealthInput): number {
  const savings = Math.min(30, Math.max(0, i.savingsRatePct)); // até 30 pontos
  const emergency = Math.min(20, Math.max(0, i.emergencyMonths) * (20 / 6)); // 6 meses = 20 pontos
  const effort = i.dstiPct <= 35 ? 20 : i.dstiPct <= 50 ? 10 : 0;
  const idle = i.idleCash > 2000 ? -8 : 0;
  return Math.round(Math.max(0, Math.min(100, 30 + savings + emergency + effort + idle)));
}
