import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Bar, Body, Card, Fields, H3, NumberField, Screen } from '@/components/ui';
import { eur } from '@/lib/format';
import { project, SavingsProduct } from '@/lib/savings';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

function Risk({ level }: { level: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`Risco ${level} em 7`}>
      {[1, 2, 3, 4, 5, 6, 7].map((k) => (
        <View key={k} style={{ width: 8, height: 14, borderRadius: 2, backgroundColor: k <= level ? t.brand : t.rule }} />
      ))}
    </View>
  );
}

export default function Save() {
  const t = useTheme();
  const { state, update } = useStore();
  const plan = state.savingsPlan;
  const results = state.products.map((p) => project(p, plan));
  const max = Math.max(1, ...results.map((r) => r.netValue));
  const invested = results[0]?.invested ?? 0;
  const setProduct = (id: string, patch: Partial<SavingsProduct>) =>
    update({ products: state.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  return (
    <Screen kicker="Comparador educativo" title="Onde rende mais a mesma poupança">
      <Pressable onPress={() => router.navigate('/metas')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', marginTop: -8 }}>
        <Text style={{ color: t.brand, fontWeight: '600', fontSize: 16 }}>‹ Voltar</Text>
      </Pressable>
      <Card>
        <Fields>
          <NumberField label="Por mês" suffix="€" value={plan.monthly} onChange={(v) => update({ savingsPlan: { ...plan, monthly: v } })} />
          <NumberField label="Durante" suffix="anos" value={plan.years} onChange={(v) => update({ savingsPlan: { ...plan, years: Math.min(40, Math.max(1, v)) } })} />
          <NumberField label="Valor inicial" suffix="€" value={plan.initial} onChange={(v) => update({ savingsPlan: { ...plan, initial: v } })} />
        </Fields>
      </Card>

      <Card>
        <H3>Valor líquido no fim, depois de custos e impostos</H3>
        {results.map((r) => (
          <View key={r.id} style={{ gap: 6, paddingVertical: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ color: t.ink, flexShrink: 1 }}>{r.name}</Text>
              <Text style={{ color: t.ink, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{eur(r.netValue)}</Text>
            </View>
            <Bar value={(r.netValue / max) * 100} />
          </View>
        ))}
        <Body mute>Total investido: {eur(invested)}.</Body>
      </Card>

      <Card>
        <H3>Hipóteses por produto</H3>
        {state.products.map((p) => (
          <View key={p.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.rule, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: t.ink, fontWeight: '700', flexShrink: 1 }}>{p.name}</Text>
              <Risk level={p.risk} />
            </View>
            <Body mute>
              Liquidez: {p.liquidity}. Imposto: {p.taxNote}.
            </Body>
            <Fields>
              <NumberField label="Rentabilidade bruta/ano" suffix="%" value={p.grossReturnPct} onChange={(v) => setProduct(p.id, { grossReturnPct: v })} />
              <NumberField label="Custos/ano" suffix="%" value={p.annualCostPct} onChange={(v) => setProduct(p.id, { annualCostPct: v })} />
            </Fields>
          </View>
        ))}
      </Card>

      <Body mute>
        As rentabilidades são hipóteses editáveis, não promessas. Produtos com mais risco podem render menos ou perder valor. Esta comparação é educativa e não é uma recomendação personalizada.
      </Body>
    </Screen>
  );
}
