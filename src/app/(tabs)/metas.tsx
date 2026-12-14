import { Link } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Bar, Body, Button, Card, Fields, H3, Label, NumberField, Row, Screen } from '@/components/ui';
import { summarize } from '@/lib/budget';
import { simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow } from '@/lib/format';
import { freeCashAfterGoals, Goal, goalStatus } from '@/lib/plan';
import { useCategories, useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

export default function Goals() {
  const t = useTheme();
  const { state, update } = useStore();
  const cats = useCategories();
  const budget = summarize(state.income, state.transactions, cats);
  const m = simulateMortgage(state.mortgage);
  const house: Goal = { id: 'casa', name: 'Entrada e custos da casa', target: m.cashTotal, saved: state.saved, monthly: state.monthlySaving };
  const all = [house, ...state.goals];
  const free = freeCashAfterGoals(state.income, budget.spent, all);
  const committed = all.reduce((a, g) => a + (g.saved < g.target ? g.monthly : 0), 0);

  const setGoal = (id: string, patch: Partial<Goal>) => {
    if (id === 'casa') {
      if (patch.saved !== undefined) update({ saved: patch.saved });
      if (patch.monthly !== undefined) update({ monthlySaving: patch.monthly });
      return;
    }
    update({ goals: state.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
  };
  const add = () => update({ goals: [...state.goals, { id: `g${Date.now()}`, name: 'Nova meta', target: 1000, saved: 0, monthly: 50 }] });
  const remove = (id: string) => update({ goals: state.goals.filter((g) => g.id !== id) });

  return (
    <Screen kicker="Metas" title={free >= 0 ? `As tuas metas cabem no orçamento, com ${eur(free)} de folga.` : `As metas pedem mais ${eur(-free)} por mês do que sobra.`}>
      <Card hero>
        <Label onBrand>Este mês</Label>
        <View style={{ flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.2)' }}>
          {[
            { v: budget.spent, c: 'rgba(255,255,255,0.55)' },
            { v: Math.min(committed, Math.max(0, state.income - budget.spent)), c: '#ffffff' },
          ].map((p, i) => (
            <View key={i} style={{ width: `${Math.max(0, Math.min(100, (p.v / Math.max(1, state.income)) * 100))}%`, backgroundColor: p.c }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 6 }}>
          {[
            ['Rendimento', eur(state.income)],
            ['Despesas', eur(budget.spent)],
            ['Metas', eur(committed)],
            ['Livre', eur(free)],
          ].map(([k, v]) => (
            <View key={k}>
              <Label onBrand>{k}</Label>
              <Text style={{ color: t.onBrand, fontSize: 20, fontWeight: '600' }}>{v}</Text>
            </View>
          ))}
        </View>
      </Card>

      {all.map((g0) => {
        const g = goalStatus(g0);
        const isHouse = g.id === 'casa';
        return (
          <Card key={g.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {isHouse ? (
                <H3>{g.name}</H3>
              ) : (
                <TextInput
                  value={g.name}
                  onChangeText={(v) => setGoal(g.id, { name: v })}
                  accessibilityLabel="Nome da meta"
                  style={[{ flex: 1, minWidth: 0, fontSize: 20, fontFamily: 'Georgia', color: t.ink, paddingVertical: 4 }, noOutline]}
                />
              )}
              {!isHouse ? (
                <Pressable onPress={() => remove(g.id)} accessibilityRole="button" accessibilityLabel={`Apagar ${g.name}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
                  <Text style={{ color: t.warn, fontWeight: '600' }}>Apagar</Text>
                </Pressable>
              ) : null}
            </View>
            <Bar value={g.progressPct} />
            <Row left={`${eur(g.saved)} de ${eur(g.target)}`} right={g.months === 0 ? 'Cumprida' : Number.isFinite(g.months) ? monthYearFromNow(g.months) : 'Sem data'} />
            <Fields>
              {!isHouse ? <NumberField label="Objetivo" suffix="€" value={g.target} onChange={(v) => setGoal(g.id, { target: v })} /> : null}
              <NumberField label="Já tenho" suffix="€" value={g.saved} onChange={(v) => setGoal(g.id, { saved: v })} />
              <NumberField label="Por mês" suffix="€" value={g.monthly} onChange={(v) => setGoal(g.id, { monthly: v })} />
            </Fields>
            {isHouse ? <Body mute>O objetivo vem do simulador no separador Casa.</Body> : null}
          </Card>
        );
      })}
      <Button title="Adicionar meta" onPress={add} />
      <Link href="/poupar" asChild>
        <Pressable accessibilityRole="link">
          <Card>
            <H3>Onde guardar o dinheiro das metas?</H3>
            <Body mute>Compara depósitos, Certificados de Aforro, PPR e ETF, já com impostos.</Body>
            <Text style={{ color: t.brand, fontWeight: '600' }}>Abrir Investir ›</Text>
          </Card>
        </Pressable>
      </Link>
    </Screen>
  );
}
