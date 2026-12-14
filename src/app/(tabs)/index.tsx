import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Bar, Big, Body, Card, H3, Label, Screen } from '@/components/ui';
import { summarize } from '@/lib/budget';
import { monthsToGoal, simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow, pct } from '@/lib/format';
import { healthScore } from '@/lib/health';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function Home() {
  const t = useTheme();
  const { state } = useStore();
  const budget = summarize(state.income, state.transactions);
  const m = simulateMortgage(state.mortgage);
  const months = monthsToGoal(m.cashTotal, state.saved, state.monthlySaving);
  const emergencyMonths = budget.spent > 0 ? state.emergencyFund / budget.spent : 0;
  const score = healthScore({ savingsRatePct: budget.savingsRatePct, emergencyMonths, dstiPct: m.dsti, idleCash: state.idleCash });

  const title =
    months === 0
      ? `Olá, ${state.name}. Já tens a entrada da casa.`
      : Number.isFinite(months)
        ? `Olá, ${state.name}. Estás a ${months} meses da entrada da casa.`
        : `Olá, ${state.name}. Vamos planear a entrada da casa.`;

  const cards = [
    { k: 'Taxa de poupança', v: pct(budget.savingsRatePct), note: budget.savingsRatePct >= 20 ? 'Acima dos 20% de referência.' : 'Abaixo dos 20% de referência.', bar: budget.savingsRatePct * 2.5 },
    { k: 'Fundo de emergência', v: eur(state.emergencyFund), note: `Cobre ${emergencyMonths.toFixed(1).replace('.', ',')} meses de despesas. Meta: 6 meses.`, bar: (emergencyMonths / 6) * 100 },
    { k: 'Prestação prevista da casa', v: eur(m.paymentWithInsurance), note: `Taxa de esforço de ${pct(m.dsti)}.`, bar: (m.dsti / 60) * 100, over: m.dsti > 50 },
    { k: 'Dinheiro parado', v: eur(state.idleCash), note: 'Na conta à ordem, a render 0%.', bar: (state.idleCash / 6000) * 100 },
  ];

  const steps = [
    { title: `Pôr os ${eur(state.idleCash)} parados a render`, note: `Cerca de ${eur(state.idleCash * 0.025 * 0.72)} líquidos por ano num produto sem risco relevante.`, href: '/poupar' as const, tab: 'Poupar' },
    { title: 'Confirmar a isenção de IMT jovem e a garantia pública', note: state.mortgage.young ? 'Já considerada na simulação.' : 'Ativa a opção no simulador se tiveres até 35 anos.', href: '/casa' as const, tab: 'Casa' },
    { title: 'Rever as categorias acima do orçamento', note: budget.byCategory.filter((c) => c.spent > c.budget).map((c) => c.name).join(', ') || 'Nenhuma este mês.', href: '/orcamento' as const, tab: 'Orçamento' },
  ];

  return (
    <Screen kicker="Dados de exemplo" title={title}>
      <Card hero>
        <Label onBrand>Saúde financeira</Label>
        <Big onBrand size={64}>{score}</Big>
        <Body onBrand>{state.idleCash > 2000 ? 'Bom ritmo. O maior ganho agora é pôr a render o dinheiro parado.' : 'Bom ritmo. Mantém o plano da casa.'}</Body>
        <View style={{ height: 12 }} />
        <Label onBrand>Objetivo: entrada e custos da casa</Label>
        <Text style={{ color: t.onBrand, fontSize: 22, fontWeight: '600' }}>
          {eur(state.saved)} de {eur(m.cashTotal)}
        </Text>
        <Bar onBrand value={(state.saved / m.cashTotal) * 100} />
        <Body onBrand>{Number.isFinite(months) && months > 0 ? `Ao ritmo de ${eur(state.monthlySaving)}/mês, chegas lá em ${monthYearFromNow(months)}.` : ' '}</Body>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {cards.map((c) => (
          <Card key={c.k} style={{ flexGrow: 1, flexBasis: 220 }}>
            <Label>{c.k}</Label>
            <Text style={{ color: t.ink, fontSize: 24, fontWeight: '600' }}>{c.v}</Text>
            <Bar value={c.bar} over={c.over} />
            <Body mute>{c.note}</Body>
          </Card>
        ))}
      </View>

      <Card>
        <H3>Próximos passos</H3>
        {steps.map((s) => (
          <Link key={s.title} href={s.href} asChild>
            <Pressable accessibilityRole="link" style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.rule }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontWeight: '600', fontSize: 15 }}>{s.title}</Text>
                <Body mute>{s.note}</Body>
              </View>
              <Text style={{ color: t.brand, fontWeight: '600', backgroundColor: t.surface, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' }}>{s.tab}</Text>
            </Pressable>
          </Link>
        ))}
      </Card>
      <Body mute>Simulações informativas. Não constituem aconselhamento financeiro nem recomendação personalizada.</Body>
    </Screen>
  );
}
