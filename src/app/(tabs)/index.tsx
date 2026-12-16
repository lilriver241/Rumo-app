import { Link, router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ChartCaption, LineChart } from '@/components/charts';
import { Bar, Body, Card, H3, Label, Screen } from '@/components/ui';
import { summarize } from '@/lib/budget';
import { monthsToGoal, simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow, pct } from '@/lib/format';
import { healthScore } from '@/lib/health';
import { freeCashAfterGoals, savingsPath } from '@/lib/plan';
import { useCategories, useStore } from '@/state/store';
import { useTheme } from '@/theme';

const mLabel = (i: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + i);
  return d.toLocaleDateString('pt-PT', { month: 'short', year: '2-digit' });
};

type StepHref = '/nova-despesa' | '/metas' | '/poupar' | '/casa' | '/orcamento';

export default function Home() {
  const t = useTheme();
  const { state, reset } = useStore();
  const cats = useCategories();
  const budget = summarize(state.income, state.transactions, cats);
  const hasTx = state.transactions.some((x) => x.amount < 0);
  const m = simulateMortgage(state.mortgage);
  const months = monthsToGoal(m.cashTotal, state.saved, state.monthlySaving);
  const estSpending = hasTx ? budget.spent : Math.max(0, state.income - state.monthlySaving - state.mortgage.otherDebtMonthly);
  const emergency = state.goals.find((g) => g.id === 'emergencia')?.saved ?? state.emergencyFund;
  const emergencyMonths = estSpending > 0 ? emergency / estSpending : 0;
  const horizon = Math.max(6, Math.min(60, Number.isFinite(months) ? months + 3 : 36));
  const depositNet = (state.products.find((p) => p.id === 'dp')?.grossReturnPct ?? 2.2) * 0.72;
  const allGoals = [{ id: 'casa', name: '', target: m.cashTotal, saved: state.saved, monthly: state.monthlySaving }, ...state.goals];
  const free = freeCashAfterGoals(state.income, budget.spent, allGoals);
  const score = healthScore({
    savingsRatePct: hasTx ? budget.savingsRatePct : (state.monthlySaving / Math.max(1, state.income)) * 100,
    emergencyMonths,
    dstiPct: m.dsti,
    idleCash: state.idleCash,
  });
  const spentPct = state.income > 0 ? (budget.spent / state.income) * 100 : 0;
  const over = budget.byCategory.filter((c) => c.spent > c.budget).map((c) => c.name);
  const restart = () => {
    reset();
    router.replace('/bem-vindo');
  };

  const headline =
    months === 0
      ? 'Já tens o dinheiro para a entrada da casa.'
      : Number.isFinite(months)
        ? `Faltam ${months} meses para a entrada da casa.`
        : 'Define quanto poupas por mês para saberes quando compras casa.';

  const steps = (
    [
      !hasTx && { title: 'Regista a primeira despesa', note: 'Toca no botão + em baixo. Leva 5 segundos.', href: '/nova-despesa', tab: 'Registar' },
      emergencyMonths < 3 && { title: emergency > 0 ? 'Reforça o fundo de emergência' : 'Cria um fundo de emergência', note: emergency > 0 ? emergencyMonths >= 0.5 ? `Cobre ${emergencyMonths.toFixed(1).replace('.', ',')} meses de despesas. O ideal são 6.` : `Tens ${eur(emergency)} de reserva. O ideal são 6 meses de despesas.` : 'Uma reserva de 6 meses de despesas, para imprevistos.', href: '/metas', tab: 'Metas' },
      state.idleCash > 1000 && { title: `Põe os ${eur(state.idleCash)} parados a render`, note: `Cerca de ${eur((state.idleCash * depositNet) / 100)} líquidos por ano num depósito.`, href: '/poupar', tab: 'Poupar' },
      m.dsti > 40 && { title: 'A prestação da casa pesa no rendimento', note: `Taxa de esforço de ${pct(m.dsti)}. Experimenta outro preço ou prazo.`, href: '/casa', tab: 'Casa' },
      over.length > 0 && { title: 'Categorias acima do orçamento', note: over.join(', '), href: '/orcamento', tab: 'Gastos' },
    ].filter(Boolean) as { title: string; note: string; href: StepHref; tab: string }[]
  ).slice(0, 3);

  return (
    <Screen kicker={`Olá, ${state.name}`} title={headline}>
      {state.sample ? (
        <Pressable onPress={restart} accessibilityRole="button">
          <Card style={{ backgroundColor: t.surface, borderColor: t.surface }}>
            <Text style={{ color: t.ink, fontWeight: '600' }}>Estás a ver dados de exemplo.</Text>
            <Text style={{ color: t.brand, fontWeight: '600' }}>Começar com os meus números ›</Text>
          </Card>
        </Pressable>
      ) : null}

      <Link href="/casa" asChild>
        <Pressable accessibilityRole="link">
          <Card hero>
            <Label onBrand>Entrada e custos da casa</Label>
            <Text style={{ color: t.onBrand, fontSize: 28, fontWeight: '700' }}>
              {eur(state.saved)} <Text style={{ fontSize: 18, fontWeight: '400' }}>de {eur(m.cashTotal)}</Text>
            </Text>
            <Bar onBrand value={(state.saved / Math.max(1, m.cashTotal)) * 100} />
            <Body onBrand>
              {Number.isFinite(months) && months > 0
                ? `Poupando ${eur(state.monthlySaving)} por mês, chegas lá em ${monthYearFromNow(months)}. Prestação prevista: ${eur(m.paymentWithInsurance)}/mês.`
                : months === 0
                  ? `Prestação prevista: ${eur(m.paymentWithInsurance)}/mês.`
                  : 'Toca para ajustar a casa e o plano.'}
            </Body>
            <Text style={{ color: t.onBrand, fontWeight: '600' }}>Ver simulação ›</Text>
          </Card>
        </Pressable>
      </Link>

      <Link href="/orcamento" asChild>
        <Pressable accessibilityRole="link">
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <H3>Este mês</H3>
              <Text style={{ color: t.mute, fontSize: 13 }}>Saúde financeira {score}/100</Text>
            </View>
            {hasTx ? (
              <>
                <Text style={{ color: t.ink, fontSize: 16 }}>
                  Gastaste <Text style={{ fontWeight: '700' }}>{eur(budget.spent)}</Text> de {eur(state.income)}.
                </Text>
                <Bar value={spentPct} over={spentPct > 100} />
                <Text style={{ color: free >= 0 ? t.brand : t.warn, fontWeight: '600', fontSize: 16 }}>
                  {free >= 0 ? `Ainda tens ${eur(free)} livres depois das metas.` : `Faltam ${eur(-free)} para cumprires as metas este mês.`}
                </Text>
              </>
            ) : (
              <Body mute>Ainda sem despesas registadas. Regista à medida que gastas, ou importa o extrato do banco em Gastos.</Body>
            )}
          </Card>
        </Pressable>
      </Link>

      {steps.length ? (
        <Card>
          <H3>O que fazer a seguir</H3>
          {steps.map((s) => (
            <Link key={s.title} href={s.href} asChild>
              <Pressable accessibilityRole="link" style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.rule }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontWeight: '600', fontSize: 15 }}>{s.title}</Text>
                  <Body mute>{s.note}</Body>
                </View>
                <Text style={{ color: t.brand, fontWeight: '600' }}>{s.tab} ›</Text>
              </Pressable>
            </Link>
          ))}
        </Card>
      ) : null}

      <Card>
        <H3>{Number.isFinite(months) ? 'Como cresce a tua poupança' : 'A tua poupança nos próximos 3 anos'}</H3>
        <LineChart
          height={200}
          yFormat={(v) => `${Math.round(v / 1000)} mil €`}
          target={{ value: m.cashTotal, label: 'Meta da casa' }}
          series={[{ label: 'Poupança', values: savingsPath(state.saved, state.monthlySaving, horizon, depositNet), color: t.brand }]}
          marker={Number.isFinite(months) && months > 0 ? { index: months, label: mLabel(months) } : undefined}
          xLabels={[
            { index: 0, label: 'Hoje' },
            { index: Math.round(horizon / 2), label: mLabel(Math.round(horizon / 2)) },
            { index: horizon, label: mLabel(horizon) },
          ]}
        />
        <ChartCaption>Inclui juros de um depósito a {pct(depositNet, 2)} líquidos.</ChartCaption>
      </Card>

      <Link href="/copia" asChild>
        <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: t.brand, textAlign: 'center', fontWeight: '600' }}>Guardar ou repor cópia dos meus dados</Text>
        </Pressable>
      </Link>
      <Pressable onPress={restart} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: t.mute, textAlign: 'center' }}>Recomeçar com outras respostas</Text>
      </Pressable>
      <Body mute>Simulações informativas. Não constituem aconselhamento financeiro.</Body>
    </Screen>
  );
}
