import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ChartCaption, LineChart } from '@/components/charts';
import { Bar, Big, Body, Card, H3, Label, Screen } from '@/components/ui';
import { summarize } from '@/lib/budget';
import { monthsToGoal, simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow, pct } from '@/lib/format';
import { healthScore } from '@/lib/health';
import { freeCashAfterGoals, savingsPath } from '@/lib/plan';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function Home() {
  const t = useTheme();
  const { state } = useStore();
  const budget = summarize(state.income, state.transactions);
  const m = simulateMortgage(state.mortgage);
  const months = monthsToGoal(m.cashTotal, state.saved, state.monthlySaving);
  const emergency = state.goals.find((g) => g.id === 'emergencia')?.saved ?? state.emergencyFund;
  const emergencyMonths = budget.spent > 0 ? emergency / budget.spent : 0;
  const horizon = Math.max(6, Math.min(60, Number.isFinite(months) ? months + 3 : 36));
  const depositNet = (state.products.find((p) => p.id === 'dp')?.grossReturnPct ?? 2.2) * 0.72;
  const free = freeCashAfterGoals(state.income, budget.spent, [{ id: 'casa', name: '', target: m.cashTotal, saved: state.saved, monthly: state.monthlySaving }, ...state.goals]);
  const mLabel = (i: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + i);
    return d.toLocaleDateString('pt-PT', { month: 'short', year: '2-digit' });
  };
  const score = healthScore({ savingsRatePct: budget.savingsRatePct, emergencyMonths, dstiPct: m.dsti, idleCash: state.idleCash });

  const title =
    months === 0
      ? `Olá, ${state.name}. Já tens a entrada da casa.`
      : Number.isFinite(months)
        ? `Olá, ${state.name}. Estás a ${months} meses da entrada da casa.`
        : `Olá, ${state.name}. Vamos planear a entrada da casa.`;

  const cards = [
    { k: 'Taxa de poupança', v: pct(budget.savingsRatePct), note: budget.savingsRatePct >= 20 ? 'Acima dos 20% de referência.' : 'Abaixo dos 20% de referência.', bar: budget.savingsRatePct * 2.5 },
    { k: 'Fundo de emergência', v: eur(emergency), note: `Cobre ${emergencyMonths.toFixed(1).replace('.', ',')} meses de despesas. Meta: 6 meses.`, bar: (emergencyMonths / 6) * 100 },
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

      <Card>
        <H3>{`Chegas aos ${eur(m.cashTotal)} da entrada em ${Number.isFinite(months) ? monthYearFromNow(months) : '—'}`}</H3>
        <LineChart
          height={220}
          yFormat={(v) => `${Math.round(v / 1000)} mil €`}
          target={{ value: m.cashTotal, label: 'Meta' }}
          series={[{ label: 'Poupança', values: savingsPath(state.saved, state.monthlySaving, horizon, depositNet), color: t.brand }]}
          marker={Number.isFinite(months) && months > 0 ? { index: months, label: `Meta em ${mLabel(months)}` } : undefined}
          xLabels={[
            { index: 0, label: 'Hoje' },
            { index: Math.round(horizon / 2), label: mLabel(Math.round(horizon / 2)) },
            { index: horizon, label: mLabel(horizon) },
          ]}
        />
        <ChartCaption>
          Poupando {eur(state.monthlySaving)} por mês. Num depósito a {pct(depositNet, 2)} líquidos, os juros somam cerca de{' '}
          {eur(savingsPath(state.saved, state.monthlySaving, horizon, depositNet)[horizon] - savingsPath(state.saved, state.monthlySaving, horizon)[horizon])} até{' '}
          {mLabel(horizon)}.
        </ChartCaption>
      </Card>

      <Link href="/metas" asChild>
        <Pressable accessibilityRole="link">
          <Card>
            <Label>Este mês, depois das despesas e das metas</Label>
            <Text style={{ color: free >= 0 ? t.brand : t.warn, fontSize: 26, fontWeight: '600' }}>{free >= 0 ? `${eur(free)} livres` : `Faltam ${eur(-free)}`}</Text>
            <Body mute>Rendimento {eur(state.income)} menos despesas {eur(budget.spent)} menos o que vai para as metas. Ver metas →</Body>
          </Card>
        </Pressable>
      </Link>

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
