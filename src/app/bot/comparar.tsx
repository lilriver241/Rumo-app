import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { AssetChecklist } from '@/components/asset-checklist';
import { useCandleColors } from '@/components/candles';
import { Body, Button, Card, Disclosure, H3 } from '@/components/ui';
import { compareStrategies, strategyOf } from '@/lib/bot';
import { signedPct } from '@/lib/format';
import { todayIso } from '@/lib/input';
import { useAllAssets, useFx, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

const CAPITAL = 5000;

/** Corre todas as estratégias nos mesmos ativos e mostra qual teria rendido mais. */
export default function Comparar() {
  const t = useTheme();
  const col = useCandleColors();
  const { state } = useStore();
  const { data: index } = useMarketIndex();
  const { data: fx, error: fxError } = useFx();
  const [symbols, setSymbols] = useState<string[]>(state.favorites.filter((s) => !s.startsWith('^') && s !== 'PSI20.LS').slice(0, 10));
  const { data: assets } = useAllAssets((index?.assets ?? []).filter((a) => symbols.includes(a.symbol)).map((a) => a.file));
  const today = todayIso();
  const rows = useMemo(() => {
    if (!assets || !symbols.length || (!fx && !fxError) || symbols.some((s) => !assets.some((a) => a.symbol === s))) return null;
    return compareStrategies(symbols, CAPITAL, state.orderCosts, assets, fx?.usdPerEur ?? [], today);
  }, [assets, symbols, fx, fxError, state.orderCosts, today]);
  const best = rows?.[0];
  const bestShort = rows ? [...rows].sort((a, b) => (b.short ?? -Infinity) - (a.short ?? -Infinity))[0] : null;
  const cell = { width: 70, textAlign: 'right' as const, fontSize: 15, fontWeight: '600' as const, fontVariant: ['tabular-nums' as const] };
  const tone = (v: number | null) => ({ color: v == null ? t.mute : v >= 0 ? col.up : col.down });

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 28, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <Body>{`O que teria acontecido a ${CAPITAL} € com cada estratégia, nos mesmos ativos e com os custos da tua corretora.`}</Body>
      <Disclosure title={`Ativos usados (${symbols.length})`} initiallyOpen={!symbols.length}>
        <AssetChecklist value={symbols} onChange={setSymbols} max={10} />
      </Disclosure>
      {!symbols.length ? <Body>Escolhe pelo menos um ativo.</Body> : !rows ? <ActivityIndicator color={t.ink} /> : null}
      {rows && best ? (
        <Card>
          <H3>{`Rendeu mais: ${strategyOf(best.strategy).label}`}</H3>
          <Body>{bestShort && bestShort.strategy !== best.strategy ? `No último ano ganhou outra: ${strategyOf(bestShort.strategy).label}. Quando a vencedora muda com o período, é sinal de que pode ser sorte.` : 'Também foi a que mais rendeu no último ano.'}</Body>
          <View>
            <View style={{ flexDirection: 'row', gap: 6, paddingVertical: 6 }}>
              <Text style={{ flex: 1 }} />
              {['3 anos', '1 ano', 'Pior queda'].map((h) => <Text key={h} style={{ width: 70, textAlign: 'right', color: t.mute, fontSize: 12, fontWeight: '600' }}>{h}</Text>)}
            </View>
            {rows.map((r) => (
              <View key={r.strategy} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, borderTopWidth: 1, borderTopColor: t.rule }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{strategyOf(r.strategy).label}</Text>
                  <Text style={{ color: t.mute, fontSize: 12 }}>{`${r.trades} ${r.trades === 1 ? 'operação' : 'operações'}`}</Text>
                </View>
                <Text style={[cell, tone(r.long)]}>{r.long == null ? '—' : signedPct(r.long, 0)}</Text>
                <Text style={[cell, tone(r.short)]}>{r.short == null ? '—' : signedPct(r.short, 0)}</Text>
                <Text style={[cell, { color: t.ink }]}>{signedPct(r.worst, 0)}</Text>
              </View>
            ))}
          </View>
          <Button title={`Criar bot: ${strategyOf(best.strategy).label}`} onPress={() => router.push({ pathname: '/bot/novo', params: { strategy: best.strategy, symbols: symbols.join(',') } })} />
          <Body mute>Com custos e dividendos, antes do imposto sobre os ganhos. Os ativos que escolheste hoje são, em parte, os que já subiram, o que embeleza todos os resultados. Render mais no passado não quer dizer que renda mais daqui para a frente.</Body>
        </Card>
      ) : null}
    </ScrollView>
  );
}
