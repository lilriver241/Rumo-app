import { simulateMortgage } from '@/lib/credit';
import { eur } from '@/lib/format';
import { goalStatus } from '@/lib/plan';
import { useStore } from '@/state/store';

/** Resumo das finanças da pessoa, para a IA ligar as respostas às metas. */
export function useUserContext(): () => string {
  const { state } = useStore();
  return () => {
    const m = simulateMortgage(state.mortgage);
    const house = goalStatus({ id: 'casa', name: 'Entrada e custos da casa', target: m.cashTotal, saved: state.saved, monthly: state.monthlySaving });
    const goals = state.goals.map(goalStatus);
    return [
      `Rendimento líquido mensal: ${eur(state.income)}. Poupa cerca de ${eur(state.monthlySaving)} por mês para a casa.`,
      `Casa em vista: ${eur(state.mortgage.price)}${state.mortgage.young ? ', comprador com até 35 anos (isenção jovem)' : ''}. Prestação simulada: ${eur(m.paymentWithInsurance)} por mês, taxa de esforço ${m.dsti.toFixed(0)}%.`,
      `Meta da casa: precisa de ${eur(house.target)} (entrada e custos), tem ${eur(house.saved)}; ${house.months === 0 ? 'já tem o valor' : Number.isFinite(house.months) ? `faltam cerca de ${house.months} meses` : 'sem data prevista'}.`,
      ...goals.map((g) => `Meta "${g.name}": ${eur(g.saved)} de ${eur(g.target)}.`),
      state.idleCash ? `Dinheiro parado na conta: ${eur(state.idleCash)}.` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };
}
