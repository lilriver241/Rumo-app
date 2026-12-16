import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { LineChart } from '@/components/charts';
import { Body, Card, Chips, Disclosure, Fields, H3, NumberField } from '@/components/ui';
import { eur, signedPct } from '@/lib/format';
import { Candle } from '@/lib/market';
import { backtest, ruleById, RULES } from '@/lib/strategy';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export function RulePicker() {
  const { state, update } = useStore();
  return (
    <>
      <Chips options={RULES.map((r) => ({ value: r.id, label: r.label }))} value={state.rule} onChange={(rule) => update({ rule })} />
      <Body mute>{ruleById(state.rule).about}</Body>
    </>
  );
}

function Line3({ left, a, b, head }: { left: string; a: string; b: string; head?: boolean }) {
  const t = useTheme();
  const cell = { color: head ? t.mute : t.ink, fontSize: head ? 12 : 15, fontWeight: '600' as const, width: 84, textAlign: 'right' as const, fontVariant: ['tabular-nums' as const] };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.rule }}>
      <Text style={{ flex: 1, color: t.ink, fontSize: 14 }}>{left}</Text>
      <Text style={cell}>{a}</Text>
      <Text style={cell}>{b}</Text>
    </View>
  );
}

const year = (s: number) => new Date(s * 1000).toLocaleDateString('pt-PT', { month: 'short', year: 'numeric' });

/** Compara seguir a regra com comprar e manter, neste ativo. */
export function RuleTest({ candles }: { candles: Candle[] }) {
  const t = useTheme();
  const { state, update } = useStore();
  const b = useMemo(() => backtest(candles, state.rule, state.tradeCostPct), [candles, state.rule, state.tradeCostPct]);
  const thin = (v: number[]) => {
    const step = Math.max(1, Math.floor(v.length / 200));
    return v.filter((_, i) => i % step === 0 || i === v.length - 1).map((x) => x * 1000);
  };
  const diff = b ? b.rule.totalPct - b.hold.totalPct : 0;
  return (
    <Card>
      <H3>E se tivesses seguido a regra?</H3>
      <RulePicker />
      {!b ? (
        <Body mute>Ainda não há histórico suficiente para testar (são precisos cerca de 260 dias de cotações).</Body>
      ) : (
        <>
          <Body>
            {Math.abs(diff) < 1
              ? 'Neste período, seguir a regra deu quase o mesmo que comprar e manter.'
              : diff > 0
                ? `Neste período, a regra rendeu mais ${eur(diff * 10)} por cada 1000 € do que comprar e manter.`
                : `Neste período, a regra rendeu menos ${eur(-diff * 10)} por cada 1000 € do que comprar e manter.`}
          </Body>
          <LineChart
            series={[
              { label: 'Manter', values: thin(b.holdCurve), color: t.mute, dashed: true },
              { label: 'Regra', values: thin(b.ruleCurve), color: t.brand },
            ]}
            xLabels={[
              { index: 0, label: year(b.from) },
              { index: thin(b.ruleCurve).length - 1, label: year(b.to) },
            ]}
            yFormat={(v) => eur(v)}
          />
          <View>
            <Line3 head left="" a="Regra" b="Manter" />
            <Line3 left="Resultado total" a={signedPct(b.rule.totalPct, 1)} b={signedPct(b.hold.totalPct, 1)} />
            <Line3 left="Por ano" a={signedPct(b.rule.cagrPct, 1)} b={signedPct(b.hold.cagrPct, 1)} />
            <Line3 left="Maior queda" a={signedPct(b.rule.maxDrawdownPct, 1)} b={signedPct(b.hold.maxDrawdownPct, 1)} />
            <Line3 left="1.ª metade do período" a={signedPct(b.halves[0].rule, 1)} b={signedPct(b.halves[0].hold, 1)} />
            <Line3 left="2.ª metade do período" a={signedPct(b.halves[1].rule, 1)} b={signedPct(b.halves[1].hold, 1)} />
          </View>
          <Body mute>
            {`${b.trades === 0 ? 'Nenhuma operação fechada' : `${b.trades} ${b.trades === 1 ? 'operação fechada' : 'operações fechadas'}, ${b.wins} com ganho`}. Dentro do mercado ${b.timeInPct.toFixed(0)}% do tempo.${b.trades < 10 ? ' São poucas operações: o resultado pode ser só sorte.' : ''}`}
          </Body>
          <Disclosure title="Como é feita a conta">
            <Fields>
              <NumberField label="Custo por compra ou venda" suffix="%" value={state.tradeCostPct} onChange={(v) => update({ tradeCostPct: Math.min(10, Math.max(0, v)) })} hint="Comissão e diferença de preço" />
            </Fields>
            <Body mute>
              O sinal sai no fecho do dia e a operação simulada faz-se na abertura do dia seguinte. O dinheiro fora do mercado não rende. Não inclui impostos, que pesam mais na regra porque vende mais vezes, nem dividendos, que pesam mais em quem mantém.
            </Body>
          </Disclosure>
        </>
      )}
      <Body mute>O passado não garante o futuro. Isto é um teste, não uma recomendação.</Body>
    </Card>
  );
}
