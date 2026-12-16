import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { RulePicker } from '@/components/rule-test';
import { Body, Button, Card, Chips, Disclosure, H3, Screen } from '@/components/ui';
import { money, signedPct } from '@/lib/format';
import { backtest, closedCandles, ruleState, signalKey, signals } from '@/lib/strategy';
import { useAllAssets, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

const RECENT_DAYS = 60;
const day = (s: number) => new Date(s * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });

export default function Sinais() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const { data: index, error, reload } = useMarketIndex();
  const [scope, setScope] = useState<'meus' | 'todos'>('meus');
  // "Todos" descarrega o histórico completo da lista, por isso só a pedido
  const mine = new Set([...state.favorites, ...state.operations.map((o) => o.symbol)]);
  const { data: assets, failed } = useAllAssets(index?.assets.filter((a) => scope === 'todos' || mine.has(a.symbol)).map((a) => a.file) ?? []);

  const rows = useMemo(
    () =>
      (assets ?? []).map((a) => {
        const c = closedCandles(a);
        return { a, last: c[c.length - 1], inside: ruleState(c, state.rule).at(-1) ?? null, signals: signals(c, state.rule), test: backtest(c, state.rule, { costPct: state.tradeCostPct, kind: a.kind, dividends: a.dividends }) };
      }),
    [assets, state.rule, state.tradeCostPct],
  );
  const recent = useMemo(() => {
    const since = Date.now() / 1000 - RECENT_DAYS * 86400;
    return rows.flatMap((r) => r.signals.slice(-1).filter((s) => s.time >= since).map((s) => ({ ...r, s }))).sort((x, y) => y.s.time - x.s.time);
  }, [rows]);

  const tested = rows.flatMap((r) => (r.test ? [{ a: r.a, rule: r.test.rule, hold: r.test.hold }] : [])).sort((x, y) => y.rule.netPct - y.hold.netPct - (x.rule.netPct - x.hold.netPct));
  const better = tested.filter((x) => x.rule.netPct > x.hold.netPct).length;
  const calmer = tested.filter((x) => x.rule.maxDrawdownPct > x.hold.maxDrawdownPct).length;

  const decide = (key: string, v: 'segui' | 'ignorei' | null) => {
    const next = { ...state.signalDecisions };
    if (v) next[key] = v;
    else delete next[key];
    update({ signalDecisions: next });
  };

  if (error && !index)
    return (
      <Screen inStack title="Sinais">
      <Card>
        <H3>Ainda sem cotações</H3>
        <Body mute>Os sinais precisam das cotações, que são atualizadas várias vezes por dia.</Body>
        <Button ghost title="Tentar outra vez" onPress={reload} />
      </Card>
      </Screen>
    );

  return (
    <Screen inStack title="Sinais">
      <Chips options={[{ value: 'meus', label: 'Favoritos e carteira' }, { value: 'todos', label: 'Todos os ativos' }]} value={scope} onChange={setScope} />
      <Card>
        <H3>Escolhe uma regra</H3>
        <RulePicker />
      </Card>

      {index && !mine.size && scope === 'meus' ? <Body>Junta favoritos para veres os sinais deles.</Body> : !assets ? (
        <Card>
          <ActivityIndicator color={t.brand} />
          <Body mute>A calcular os sinais…</Body>
        </Card>
      ) : (
        <>
          <Card>
            <H3>O que a regra faria hoje</H3>
            {rows.map(({ a, inside, signals: ss }) => (
              <Pressable
                key={a.symbol}
                onPress={() => router.push({ pathname: '/ativo/[symbol]', params: { symbol: a.symbol } })}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.rule }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: t.ink, fontSize: 15 }}>{a.name}</Text>
                  <Text style={{ color: t.mute, fontSize: 12 }}>{ss.length ? `desde ${new Date(ss.at(-1)!.time * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'sem mudanças no histórico'}</Text>
                </View>
                <Text style={{ color: inside == null ? t.mute : inside ? col.up : col.down, fontWeight: '600' }}>{inside == null ? 'Sem dados' : inside ? '▲ Ter' : '▼ Não ter'}</Text>
              </Pressable>
            ))}
            {failed ? <Body mute>{`${failed} ${failed === 1 ? 'ativo ficou' : 'ativos ficaram'} de fora porque as cotações não abriram.`}</Body> : null}
          </Card>

          {tested.length ? (
            <Card>
              <H3>No passado, compensou?</H3>
              <Body>{`Rendeu mais do que comprar e manter em ${better} de ${tested.length} ativos, já com custos e imposto. Teve quedas menores em ${calmer}.`}</Body>
              {better < tested.length / 2 ? <Body>Neste período, quem comprou e não mexeu ficou melhor na maioria dos ativos. Lê os sinais como informação, não como uma ordem para comprar ou vender.</Body> : null}
              <Disclosure title="Ver ativo a ativo">
              <View>
                <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 6 }}>
                  <Text style={{ flex: 1 }} />
                  <Text style={{ width: 78, textAlign: 'right', color: t.mute, fontSize: 12, fontWeight: '600' }}>Regra</Text>
                  <Text style={{ width: 78, textAlign: 'right', color: t.mute, fontSize: 12, fontWeight: '600' }}>Manter</Text>
                </View>
                {tested.map((x) => (
                  <View key={x.a.symbol} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.rule }}>
                    <Text style={{ flex: 1, color: t.ink, fontSize: 14 }}>{x.a.name}</Text>
                    <Text style={{ width: 78, textAlign: 'right', color: t.ink, fontSize: 14, fontWeight: x.rule.netPct > x.hold.netPct ? '700' : '400', fontVariant: ['tabular-nums'] }}>{signedPct(x.rule.netPct, 1)}</Text>
                    <Text style={{ width: 78, textAlign: 'right', color: t.ink, fontSize: 14, fontWeight: x.hold.netPct >= x.rule.netPct ? '700' : '400', fontVariant: ['tabular-nums'] }}>{signedPct(x.hold.netPct, 1)}</Text>
                  </View>
                ))}
              </View>
              <Body mute>Resultado líquido nos últimos 4 anos, aproximadamente. A negrito, o melhor dos dois. Experimentar várias regras e ficar com a que ganhou no passado é uma forma fácil de te enganares.</Body>
              </Disclosure>
            </Card>
          ) : null}

          <Card>
            <H3>{`Mudanças nos últimos ${RECENT_DAYS} dias`}</H3>
            {recent.length ? <Body mute>A mais recente de cada ativo.</Body> : null}
            {recent.length === 0 ? <Body mute>Nenhum ativo mudou de estado com esta regra. É normal: mudar pouco também poupa comissões.</Body> : null}
            {recent.map(({ a, s, last }) => {
              const key = signalKey(a.symbol, state.rule, s.time);
              const done = state.signalDecisions[key];
              const inn = s.side === 'entrada';
              return (
                <View key={key} style={{ borderTopWidth: 1, borderTopColor: t.rule, paddingVertical: 12, gap: 8 }}>
                  <View>
                    <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{a.name}</Text>
                    <Text style={{ color: inn ? col.up : col.down, fontSize: 14, fontWeight: '600' }}>{`${inn ? '▲ Entrou' : '▼ Saiu'} a ${day(s.time)}, a ${money(s.price, a.currency)}`}</Text>
                    <Text style={{ color: t.mute, fontSize: 13 }}>{`Desde então: ${signedPct((last[4] / s.price - 1) * 100, 1)}`}</Text>
                  </View>
                  {a.kind === 'Índice' ? null : done ? (
                    <Pressable onPress={() => decide(key, null)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
                      <Text style={{ color: t.mute, fontSize: 14 }}>
                        {done === 'segui' ? 'Seguiste este sinal. ' : 'Ignoraste este sinal. '}
                        <Text style={{ color: t.brand, fontWeight: '600' }}>Alterar</Text>
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Button title="Segui e registar" onPress={() => router.push({ pathname: '/nova-operacao', params: { symbol: a.symbol, side: inn ? 'compra' : 'venda', signal: key, mode: state.account } })} />
                      <Button ghost title="Ignorei" onPress={() => decide(key, 'ignorei')} />
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        </>
      )}
      <Body mute>Os sinais usam só o preço de fecho e descrevem o passado. Abre um ativo para ver se a regra teria compensado. O Rumo não compra nem vende nada: as ordens são dadas por ti, na tua corretora.</Body>
    </Screen>
  );
}
