import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { PriceLine } from '@/components/price-line';
import { Body, Button, Card, H3, LinkRow, Screen } from '@/components/ui';
import { starterBots, strategyOf } from '@/lib/bot';
import { todayIso } from '@/lib/input';
import { cash, signedPct } from '@/lib/format';
import { useBotRuns } from '@/state/bots';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function Bots() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const runs = useBotRuns(state.bots);
  const result = (id: string, capital: number) => {
    const points = runs?.get(id)?.points;
    return points?.length ? points[points.length - 1].value / capital : 1;
  };
  const ranked = [...state.bots].sort((a, b) => result(b.id, b.capital) - result(a.id, a.capital));
  const autopilot = () => update({ bots: [...state.bots, ...starterBots(state.favorites.filter((s) => !s.startsWith('^') && s !== 'PSI20.LS'), state.orderCosts, todayIso(), Date.now())] });
  return (
    <Screen title="Bots">
      {!state.bots.length ? (
        <Card>
          <H3>Três bots, três maneiras de investir</H3>
          <Body>Cada um começa com 5000 € de treino.</Body>
          <Button title="Ligar os 3 bots" onPress={autopilot} />
        </Card>
      ) : null}
      {ranked.map((b) => {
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
                <Text style={{ color: t.mute, fontSize: 13 }}>{strategyOf(b.strategy).short}</Text>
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
            <Text style={{ color: t.ink, fontSize: 14 }}>{r?.stopped ?? (r && !p ? 'Começa na próxima sessão' : r?.next.length ? 'Vai mexer na próxima sessão' : 'Sem mudanças')}</Text>
          </Pressable>
        );
      })}
      <View>
        <LinkRow title="Criar o meu bot" onPress={() => router.push('/bot/novo')} />
        {state.advanced ? <LinkRow title="Que estratégia rendeu mais?" note="Compara todas nos últimos 3 anos" onPress={() => router.push('/bot/comparar')} /> : null}
        {state.advanced ? <LinkRow title="Sinais" note="O que cada regra faria agora em cada ativo" onPress={() => router.push('/sinais')} /> : null}
      </View>
    </Screen>
  );
}
