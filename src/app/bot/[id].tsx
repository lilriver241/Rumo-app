import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { ListRow, openAsset } from '@/components/asset-row';
import { useCandleColors } from '@/components/candles';
import { PriceLine } from '@/components/price-line';
import { Body, Button, Card, Disclosure, H3, Row } from '@/components/ui';
import { sinceCreated, strategyOf } from '@/lib/bot';
import { cash, money, signedPct } from '@/lib/format';
import { todayIso } from '@/lib/input';
import { quantityText } from '@/lib/ticket';
import { useBotRuns } from '@/state/bots';
import { useStore } from '@/state/store';
import { display, useTheme } from '@/theme';

const day = (s: number) => new Date(s * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const isoDay = (iso: string) => iso.split('-').reverse().join('/');

export default function BotDetalhe() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bot = state.bots.find((b) => b.id === id);
  const runs = useBotRuns(state.bots);
  const [scrub, setScrub] = useState<number | null>(null);
  const [ask, setAsk] = useState<'parar' | 'apagar' | null>(null);
  const [all, setAll] = useState(false);

  if (!bot)
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Body>Este bot já não existe.</Body>
        <Button title="Ver os meus bots" onPress={() => router.dismissTo('/bot')} />
      </View>
    );
  const run = runs?.get(bot.id);
  const last = run?.points[run.points.length - 1];
  const at = scrub == null ? last : run?.points[scrub];
  const value = at?.value ?? bot.capital;
  const g = (value / bot.capital - 1) * 100;
  const diff = last ? last.value - last.hold : 0;
  const since = run ? sinceCreated(bot, run) : null;
  const trades = [...(run?.trades ?? [])].reverse();
  const closed = trades.filter((x) => x.gainEur != null);
  const past = bot.start < bot.created;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 48, gap: 28, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      <Stack.Screen options={{ title: bot.name }} />
      <View>
        <Text style={{ color: t.mute, fontSize: 14 }}>{at && scrub != null ? day(at.day) : 'Dinheiro de treino, preços reais'}</Text>
        <Text accessibilityRole="header" style={{ color: t.ink, fontFamily: display, fontWeight: '700', fontSize: 42, lineHeight: 50, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>{cash(value, 'EUR')}</Text>
        {last ? <Text style={{ color: g >= 0 ? col.up : col.down, fontSize: 15, fontWeight: '600' }}>{`${signedPct(g)} desde ${isoDay(bot.start)}`}</Text> : null}
      </View>
      {!run ? <ActivityIndicator color={t.ink} /> : null}
      {run && run.points.length > 1 ? <PriceLine values={run.points.map((p) => p.value)} onScrub={setScrub} label={`Evolução do bot, ${run.points.length} sessões`} /> : null}

      {run && last ? (
        <Card>
          <H3>Está a compensar?</H3>
          <Body>{Math.abs(diff) < 1 ? 'Está praticamente igual a comprar tudo no primeiro dia e não mexer.' : `Tem ${cash(Math.abs(diff), 'EUR')} ${diff > 0 ? 'a mais' : 'a menos'} do que comprar tudo no primeiro dia e não mexer.`}</Body>
          <Row left="Bot" right={signedPct((last.value / bot.capital - 1) * 100, 1)} />
          <Row left="Comprar e manter" right={signedPct((last.hold / bot.capital - 1) * 100, 1)} />
          <Row left="Maior queda do bot" right={signedPct(run.worstPct, 1)} />
          <Row left="Operações" right={`${run.trades.length}`} />
          {closed.length ? <Row left="Vendas com ganho" right={`${closed.filter((x) => x.gainEur! > 0).length} de ${closed.length}`} /> : null}
          {past ? <Row left={`Desde que o criaste, a ${isoDay(bot.created)}`} right={since == null ? 'ainda sem sessões' : signedPct(since, 1)} /> : null}
          {past ? <Body mute>O que está antes da criação é teste do passado, e é fácil um bot parecer bom no passado. O que conta é a última linha, ao fim de alguns meses.</Body> : null}
        </Card>
      ) : run ? (
        <Body mute>Acabou de começar. Os primeiros resultados aparecem depois do próximo fecho da bolsa.</Body>
      ) : null}

      {run ? (
        <Card>
          <H3>O que vai fazer a seguir</H3>
          {run.stopped ? <Body>{run.stopped}</Body> : null}
          {!run.stopped && !run.next.length ? <Body>Nada. Fica como está.</Body> : null}
          {run.next.map((p) => (
            <View key={p.symbol} style={{ backgroundColor: t.surface, borderRadius: 16, padding: 16, gap: 10 }}>
              <View>
                <Text style={{ color: p.side === 'compra' ? col.up : col.down, fontSize: 14, fontWeight: '700' }}>{p.side === 'compra' ? 'Comprar' : 'Vender'}</Text>
                <Text style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{p.name}</Text>
                <Text style={{ color: t.mute, fontSize: 14 }}>{`Cerca de ${cash(p.eur, 'EUR')}, ${quantityText(+p.quantity.toFixed(4))} un. · ${p.reason}`}</Text>
              </View>
              <Text onPress={() => router.push({ pathname: '/nova-operacao', params: { symbol: p.symbol, side: p.side, mode: 'real', qty: String(+p.quantity.toFixed(6)) } })} accessibilityRole="button" style={{ color: t.mute, fontSize: 14, paddingVertical: 6 }}>Copiei isto na corretora ›</Text>
            </View>
          ))}
          {run.next.length ? <Body mute>Faz isto sozinho, na conta de treino. É o que a estratégia manda, não uma recomendação para ti.</Body> : null}
        </Card>
      ) : null}

      {run ? (
        <Card>
          <H3>O que tem agora</H3>
          <View>
            {run.positions.map((p) => <ListRow key={p.symbol} symbol={p.symbol} title={p.name} note={`${quantityText(+p.quantity.toFixed(4))} un.`} value={cash(p.valueEur, 'EUR')} change={(p.valueEur / p.costEur - 1) * 100} onPress={() => openAsset(p.symbol)} />)}
          </View>
          <Row left="Dinheiro por investir" right={cash(run.cash, 'EUR')} />
          {run.missing.length ? <Body mute>{`Sem cotações, por isso ficaram de fora: ${run.missing.join(', ')}.`}</Body> : null}
        </Card>
      ) : null}

      {trades.length ? (
        <Card>
          <H3>O que já fez</H3>
          <View>
            {(all ? trades : trades.slice(0, 6)).map((x, i) => (
              <View key={`${x.day}${x.symbol}${i}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.rule }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{`${x.side === 'compra' ? 'Comprou' : 'Vendeu'} ${x.name}`}</Text>
                  <Text style={{ color: t.mute, fontSize: 13 }}>{`${day(x.day)} · a ${money(x.price, x.currency)} · ${x.reason}`}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{cash(x.totalEur, 'EUR')}</Text>
                  {x.gainEur != null ? <Text style={{ color: x.gainEur >= 0 ? col.up : col.down, fontSize: 13, fontWeight: '600' }}>{`${x.gainEur >= 0 ? '+' : '−'}${cash(Math.abs(x.gainEur), 'EUR')}`}</Text> : null}
                </View>
              </View>
            ))}
          </View>
          {trades.length > 6 && !all ? <Button ghost title={`Ver todas (${trades.length})`} onPress={() => setAll(true)} /> : null}
        </Card>
      ) : null}

      <Disclosure title="Como funciona, parar ou apagar">
        <Row left="Estratégia" right={strategyOf(bot.strategy).label} />
        <Row left="Dinheiro inicial" right={cash(bot.capital, 'EUR')} />
        <Row left="Para se perder" right={bot.maxLossPct ? `${bot.maxLossPct}%` : 'desligado'} />
        <Row left="Vende um ativo se cair" right={bot.stopPct ? `${bot.stopPct}%` : 'desligado'} />
        <Body mute>{`${strategyOf(bot.strategy).about} Decide com o fecho do dia e negoceia na abertura seguinte, com os custos da corretora que tinhas em Definições quando o criaste. Dividendos já com imposto. Os ganhos das vendas são antes de imposto. É recalculado quando abres a app.`}</Body>

      {!bot.endedOn ? (
        <Button
          ghost
          title={ask === 'parar' ? 'Confirmar: parar o bot hoje' : 'Parar o bot'}
          onPress={() => {
            if (ask !== 'parar') return setAsk('parar');
            setAsk(null);
            update({ bots: state.bots.map((b) => (b.id === bot.id ? { ...b, endedOn: todayIso() } : b)) });
          }}
        />
      ) : (
        <Button ghost title="Voltar a ligar" onPress={() => update({ bots: state.bots.map((b) => (b.id === bot.id ? { ...b, endedOn: null } : b)) })} />
      )}
      <Button
        ghost
        title={ask === 'apagar' ? 'Confirmar: apagar o bot' : 'Apagar o bot'}
        onPress={() => {
          if (ask !== 'apagar') return setAsk('apagar');
          router.dismissTo('/bot');
          update({ bots: state.bots.filter((b) => b.id !== bot.id) });
        }}
      />
      </Disclosure>
    </ScrollView>
  );
}
