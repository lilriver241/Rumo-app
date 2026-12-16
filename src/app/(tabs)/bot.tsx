import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { PriceLine } from '@/components/price-line';
import { Body, Button, Card, H3, Screen } from '@/components/ui';
import { strategyOf } from '@/lib/bot';
import { cash, signedPct } from '@/lib/format';
import { useBotRuns } from '@/state/bots';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function Bots() {
  const t = useTheme();
  const col = useCandleColors();
  const { state } = useStore();
  const runs = useBotRuns(state.bots);
  return (
    <Screen title="Bot">
      {!state.bots.length ? (
        <Card>
          <H3>Cria o teu primeiro bot</H3>
          <Body>Escolhes a estratégia, os ativos e o dinheiro fictício. O bot compra e vende sozinho a preços reais, com custos, e mostra-te que ordem daria a seguir.</Body>
          <Body>Se gostares do resultado, és tu que dás a ordem na corretora.</Body>
        </Card>
      ) : null}
      {state.bots.map((b) => {
        const r = runs?.get(b.id);
        const p = r?.points[r.points.length - 1];
        const value = p?.value ?? b.capital;
        const g = (value / b.capital - 1) * 100;
        const step = Math.max(1, Math.floor((r?.points.length ?? 0) / 120));
        const line = (r?.points ?? []).filter((_, i, all) => i % step === 0 || i === all.length - 1).map((x) => x.value);
        return (
          <Pressable key={b.id} onPress={() => router.push({ pathname: '/bot/[id]', params: { id: b.id } })} accessibilityRole="button" accessibilityLabel={`${b.name}, ${cash(value, 'EUR')}, ${signedPct(g, 1)}`} style={{ backgroundColor: t.surface, borderRadius: 18, padding: 18, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{b.name}</Text>
                <Text style={{ color: t.mute, fontSize: 13 }}>{`${strategyOf(b.strategy).label} · ${b.symbols.length} ${b.symbols.length === 1 ? 'ativo' : 'ativos'}`}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: t.ink, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{cash(value, 'EUR')}</Text>
                {p ? <Text style={{ color: g >= 0 ? col.up : col.down, fontSize: 14, fontWeight: '600' }}>{signedPct(g, 1)}</Text> : null}
              </View>
            </View>
            {!runs ? <ActivityIndicator color={t.ink} /> : null}
            {line.length > 1 ? (
              <View pointerEvents="none">
                <PriceLine values={line} height={90} label={`Evolução de ${b.name}`} />
              </View>
            ) : null}
            <Text style={{ color: t.ink, fontSize: 14 }}>{r?.stopped ?? (r?.next.length ? `${r.next.length === 1 ? '1 ordem' : `${r.next.length} ordens`} para a próxima abertura ›` : p ? 'Sem ordens para a próxima abertura ›' : 'À espera da primeira sessão ›')}</Text>
          </Pressable>
        );
      })}
      <Button title="Criar bot" onPress={() => router.push('/bot/novo')} />
      <Button ghost title="Ver sinais de todos os ativos" onPress={() => router.push('/sinais')} />
      <Body mute>Os bots só usam dinheiro fictício. Nenhum envia ordens a uma corretora.</Body>
    </Screen>
  );
}
