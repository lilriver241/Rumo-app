import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { AiChat } from '@/components/ai-chat';
import { CandleChart, useCandleColors } from '@/components/candles';
import { RuleTest } from '@/components/rule-test';
import { Body, Button, Card, Chips, H3, Row } from '@/components/ui';
import { money, signedPct } from '@/lib/format';
import { AssetData, assetStats, describeForAI, Range, RANGES, rsi, sliceRange, sma, toWeekly } from '@/lib/market';
import { closedCandles, ruleById, ruleState, signals } from '@/lib/strategy';
import { useAsset } from '@/state/market';
import { useStore } from '@/state/store';
import { useUserContext } from '@/state/user-context';
import { useTheme } from '@/theme';

/** Diz se o preço é o fecho ou ainda está a mexer, e de quando é. */
function priceLabel(d: AssetData): string {
  const day = new Date(d.candles[d.candles.length - 1][0] * 1000).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
  const at = new Date(d.updatedAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return d.lastClosed === false ? `Sessão de ${day} ainda aberta. Preço recolhido a ${at}.` : `Fecho de ${day}. Recolhido a ${at}.`;
}

const QUICK = ['Serve para o dinheiro da entrada da casa?', 'Quanto poderia perder num ano mau?', 'Há alternativa mais diversificada ou barata?'];


export default function Ativo() {
  const t = useTheme();
  const { state } = useStore();
  const col = useCandleColors();
  const { symbol, file } = useLocalSearchParams<{ symbol: string; file?: string }>();
  const fileName = file ?? `${String(symbol).replace(/[^A-Za-z0-9.-]/g, '_')}.json`;
  const { data, error, loading } = useAsset(fileName);
  const [range, setRange] = useState<Range>('6M');
  const [mode, setMode] = useState<'velas' | 'linha'>('velas');


  const view = useMemo(() => {
    if (!data) return null;
    const all = data.candles;
    const weekly = range === '5A';
    const src = weekly ? toWeekly(all) : all;
    const closes = src.map((c) => c[4]);
    const m1 = sma(closes, weekly ? 10 : 50);
    const m2 = sma(closes, weekly ? 40 : 200);
    const r = rsi(closes, 14);
    const visible = sliceRange(src, range);
    const off = src.length - visible.length;
    return { candles: visible, ma1: m1.slice(off), ma2: m2.slice(off), rsi: r.slice(off), labels: (weekly ? ['MM10s', 'MM40s'] : ['MM50', 'MM200']) as [string, string] };
  }, [data, range]);

  const closed = useMemo(() => (data ? closedCandles(data) : []), [data]);
  const marks = useMemo(() => signals(closed, state.rule), [closed, state.rule]);
  const rule = ruleById(state.rule);
  const inside = ruleState(closed, state.rule).at(-1);
  const ruleText = `Regra de acompanhamento "${rule.label}" (${rule.about}) Estado no último fecho: ${inside == null ? 'sem histórico suficiente' : inside ? 'dentro' : 'fora'}.`;

  const stats = useMemo(() => (data ? assetStats(data.candles) : null), [data]);
  const fmt = (v: number) => money(v, data?.currency ?? 'EUR');

  const userContext = useUserContext();


  const title = data?.name ?? String(symbol);
  const dayChg = stats?.change1d ?? null;

  return (
    <>
      <Stack.Screen options={{ title, headerBackTitle: 'Investir' }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16, maxWidth: 960, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {loading && !data ? <ActivityIndicator color={t.brand} /> : null}
        {error && !data ? (
          <Card>
            <H3>Não consegui abrir as cotações</H3>
            <Body mute>{`Tenta outra vez daqui a pouco. (${error})`}</Body>
          </Card>
        ) : null}
        {data && stats && view ? (
          <>
            <View>
              <Text style={{ color: t.mute, fontSize: 13 }}>{`${data.symbol} · ${data.kind}${data.exchange ? ` · ${data.exchange}` : ''}`}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <Text style={{ color: t.ink, fontSize: 34, fontFamily: 'Georgia' }}>{fmt(stats.last)}</Text>
                <Text style={{ color: dayChg == null ? t.mute : dayChg >= 0 ? col.up : col.down, fontSize: 16, fontWeight: '600' }}>{`${signedPct(dayChg)} no último dia`}</Text>
              </View>
              <Text style={{ color: t.mute, fontSize: 13 }}>{priceLabel(data)}</Text>
            </View>

            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Chips options={RANGES.map((r) => ({ value: r, label: r }))} value={range} onChange={setRange} />
                <Chips options={[{ value: 'velas', label: 'Velas' }, { value: 'linha', label: 'Linha' }] as const} value={mode} onChange={setMode} />
              </View>
              <CandleChart candles={view.candles} ma1={view.ma1} ma2={view.ma2} rsi={view.rsi} maLabels={view.labels} format={fmt} mode={mode} signals={marks} />
              <Body mute>{`Toca e arrasta para ver cada dia. ▲ a regra "${rule.label}" passou a dentro, ▼ passou a fora. Linhas amarela e azul: médias móveis.`}</Body>
              {data.kind !== 'Índice' ? (
                <>
                  <Button title="Simular compra" onPress={() => router.push({ pathname: '/simular', params: { symbol: data.symbol } })} />
                  <Button ghost title="Registar operação neste ativo" onPress={() => router.push({ pathname: '/nova-operacao', params: { symbol: data.symbol } })} />
                </>
              ) : null}
            </Card>

            <RuleTest candles={closed} kind={data.kind} dividends={data.dividends} />

            <Card>
              <H3>Em números</H3>
              <Row left="Último mês" right={signedPct(stats.change1m, 1)} />
              <Row left="Último ano" right={signedPct(stats.change1y, 1)} />
              <Row left="5 anos" right={signedPct(stats.change5y, 1)} />
              <Row left="Crescimento médio por ano" right={signedPct(stats.cagr, 1)} />
              <Row left="Volatilidade (1 ano)" right={`${stats.volatility1y.toFixed(1).replace('.', ',')}%`} />
              <Row left="Maior queda em 5 anos" right={signedPct(stats.maxDrawdown5y, 1)} />
              <Row left="Distância ao máximo de 52 semanas" right={signedPct(stats.fromHigh52, 1)} />
              <Row left="RSI 14" right={stats.rsi14 == null ? '—' : `${stats.rsi14.toFixed(0)} ${stats.rsi14 > 70 ? '(esticado)' : stats.rsi14 < 30 ? '(muito vendido)' : '(neutro)'}`} />
              <Row left="Tendência (médias 50 e 200 dias)" right={stats.trend} strong />
            </Card>

            <AiChat
              startLabel="Analisar com IA"
              startQuestion="Analisa este ativo para mim."
              quick={QUICK}
              placeholder="Pergunta o que quiseres sobre este ativo"
              intro="Liga a IA com a tua chave da Anthropic para teres uma análise deste ativo, com notícias recentes e ligada às tuas metas."
              firstMessage={(q) => `Dados do ativo (fecho diário):\n${describeForAI(data, data.candles)}\n${ruleText}\n\nContexto da pessoa:\n${userContext()}\n\nPedido: ${q}`}
            />
          </>
        ) : null}
      </ScrollView>
    </>
  );
}
