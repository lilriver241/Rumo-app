import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiChat } from '@/components/ai-chat';
import { Badge } from '@/components/asset-row';
import { CandleChart, useCandleColors } from '@/components/candles';
import { StarIcon } from '@/components/icons';
import { PriceLine } from '@/components/price-line';
import { RuleTest } from '@/components/rule-test';
import { TradingView } from '@/components/tradingview';
import { Body, Button, Card, Chips, Disclosure, H3, Row } from '@/components/ui';
import { cash, money, pct, signedPct } from '@/lib/format';
import { AssetData, assetStats, describeForAI, Range, RANGES, rsi, sliceRange, sma, toWeekly } from '@/lib/market';
import { positions } from '@/lib/portfolio';
import { closedCandles, ruleById, ruleState, signals } from '@/lib/strategy';
import { quantityText } from '@/lib/ticket';
import { useAsset, useMarketIndex } from '@/state/market';
import { useLive } from '@/state/live';
import { useStore } from '@/state/store';
import { useUserContext } from '@/state/user-context';
import { display, useTheme } from '@/theme';

/** Diz se o preço é o fecho ou ainda está a mexer, e de quando é. */
function priceLabel(d: AssetData): string {
  const day = new Date(d.candles[d.candles.length - 1][0] * 1000).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
  const at = new Date(d.updatedAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return d.lastClosed === false ? `Sessão de ${day} ainda aberta. Preço recolhido a ${at}.` : `Fecho de ${day}. Recolhido a ${at}.`;
}

const QUICK = ['Quanto poderia perder num ano mau?', 'Sobrepõe-se ao que já tenho?', 'Há alternativa mais diversificada ou barata?'];

export default function Ativo() {
  const t = useTheme();
  const col = useCandleColors();
  const insets = useSafeAreaInsets();
  const { state, update } = useStore();
  const userContext = useUserContext();
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const { data, error, loading } = useAsset(`${String(symbol).replace(/[^A-Za-z0-9.-]/g, '_')}.json`);
  const [range, setRange] = useState<Range>('6M');
  const [mode, setMode] = useState<'linha' | 'velas' | 'tv'>('linha');
  const [scrub, setScrub] = useState<number | null>(null);

  const view = useMemo(() => {
    if (!data) return null;
    const all = data.candles;
    const weekly = range === '5A';
    const src = weekly ? toWeekly(all) : all;
    const closes = src.map((c) => c[4]);
    const visible = sliceRange(src, range);
    const off = src.length - visible.length;
    return {
      candles: visible,
      closes: visible.map((c) => c[4]),
      ma1: sma(closes, weekly ? 10 : 50).slice(off),
      ma2: sma(closes, weekly ? 40 : 200).slice(off),
      rsi: rsi(closes, 14).slice(off),
      labels: (weekly ? ['MM10s', 'MM40s'] : ['MM50', 'MM200']) as [string, string],
    };
  }, [data, range]);
  const stats = useMemo(() => (data ? assetStats(data.candles) : null), [data]);
  const closed = useMemo(() => (data ? closedCandles(data) : []), [data]);
  const marks = useMemo(() => signals(closed, state.rule), [closed, state.rule]);
  const rule = ruleById(state.rule);
  const inside = ruleState(closed, state.rule).at(-1);
  const ruleText = `Regra de acompanhamento "${rule.label}" (${rule.about}) Estado no último fecho: ${inside == null ? 'sem histórico suficiente' : inside ? 'dentro' : 'fora'}.`;

  const sim = state.account === 'simulada';
  const held = positions(state.operations.filter((o) => o.mode === state.account)).list.find((p) => p.symbol === symbol && p.quantity > 0);
  const fav = state.favorites.includes(String(symbol));
  const fmt = (v: number) => money(v, data?.currency ?? 'EUR');
  const trade = (side: 'compra' | 'venda') =>
    sim ? router.push({ pathname: '/simular', params: { symbol, side } }) : router.push({ pathname: '/nova-operacao', params: { symbol, side, mode: 'real' } });

  const { quotes } = useLive();
  const { data: index } = useMarketIndex();
  const summary = index?.assets.find((a) => a.symbol === symbol);
  const quote = quotes[String(symbol)];
  const now = summary?.last ?? stats?.last ?? 0;
  const line = view ? [...view.closes.slice(0, -1), now] : [];
  const at = scrub != null && view ? view.candles[scrub] : null;
  const price = at && scrub !== line.length - 1 ? at[4] : now;
  const start = view?.closes[0] ?? 0;
  const change = start ? (price / start - 1) * 100 : 0;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable onPress={() => update({ favorites: fav ? state.favorites.filter((s) => s !== symbol) : [...state.favorites, String(symbol)] })} accessibilityRole="button" accessibilityState={{ selected: fav }} accessibilityLabel={fav ? 'Tirar dos favoritos' : 'Juntar aos favoritos'} style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
              <StarIcon color={t.ink} filled={fav} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 32, gap: 24, maxWidth: 720, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {loading && !data ? <ActivityIndicator color={t.ink} /> : null}
        {error && !data ? (
          <Card>
            <H3>Não consegui abrir as cotações</H3>
            <Body mute>{`Tenta outra vez daqui a pouco. (${error})`}</Body>
          </Card>
        ) : null}
        {data && stats && view ? (
          <>
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Badge symbol={data.symbol} />
                <View style={{ flex: 1 }}>
                  <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{data.name}</Text>
                  <Text style={{ color: t.mute, fontSize: 13 }}>{`${data.symbol} · ${data.kind}`}</Text>
                </View>
              </View>
              <Text style={{ color: t.ink, fontFamily: display, fontWeight: '700', fontSize: 42, lineHeight: 50, letterSpacing: -1.2, marginTop: 8, fontVariant: ['tabular-nums'] }}>{fmt(price)}</Text>
              <Text style={{ color: change >= 0 ? col.up : col.down, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                {`${signedPct(change)} ${at ? `até ${new Date(at[0] * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })}` : ({ '1S': 'numa semana', '1M': 'num mês', '6M': 'em 6 meses', '1A': 'num ano', '5A': 'em 5 anos' } as const)[range]}`}
              </Text>
            </View>

            <View style={{ gap: 12 }}>
              {mode === 'linha' ? (
                <PriceLine values={line} onScrub={setScrub} height={240} label={`Preço de ${data.name}, ${signedPct(change)} no período`} />
              ) : mode === 'tv' ? (
                <TradingView symbol={data.symbol} height={520} />
              ) : (
                <CandleChart candles={view.candles} ma1={view.ma1} ma2={view.ma2} rsi={view.rsi} maLabels={view.labels} format={fmt} signals={marks} />
              )}
              {mode === 'tv' ? null : <Chips options={RANGES.map((r) => ({ value: r, label: r }))} value={range} onChange={setRange} />}
              <Chips options={[{ value: 'linha', label: 'Linha' }, { value: 'velas', label: 'Velas e sinais' }, { value: 'tv', label: 'TradingView' }] as const} value={mode} onChange={(m) => { setMode(m); setScrub(null); }} />
              {mode === 'velas' ? <Body mute>{`▲ a regra "${rule.label}" passou a dentro, ▼ passou a fora. Linhas amarela e azul: médias móveis.`}</Body> : null}
              <Body mute>{quote && quote.price === now ? `● Ao vivo, ${quote.source}, ${new Date(quote.time).toLocaleTimeString('pt-PT')}. O gráfico de velas usa fechos diários.` : priceLabel(data)}</Body>
            </View>

            {mode === 'tv' ? null : <Button ghost title="Ver no TradingView" onPress={() => router.push({ pathname: '/tradingview', params: { symbol: data.symbol } })} />}

            {held ? (
              <Card>
                <H3>{sim ? 'A tua posição simulada' : 'A tua posição'}</H3>
                <Row left="Valor" right={cash(held.quantity * now, held.currency)} strong />
                <Row left="Ganho" right={`${signedPct((now / held.avgPrice - 1) * 100)} (${held.quantity * now >= held.cost ? '+' : '−'}${cash(Math.abs(held.quantity * now - held.cost), held.currency)})`} />
                <Row left="Unidades" right={quantityText(held.quantity)} />
                <Row left="Preço médio, com custos" right={fmt(held.avgPrice)} />
              </Card>
            ) : null}

            <Card>
              <H3>Números</H3>
              <Row left="Desde o fecho anterior" right={signedPct(summary?.prevClose ? (now / summary.prevClose - 1) * 100 : stats.change1d)} />
              <Row left="Último ano" right={signedPct(stats.change1y, 1)} />
              <Row left="Crescimento médio por ano" right={signedPct(stats.cagr, 1)} />
              <Row left="Maior queda em 5 anos" right={signedPct(stats.maxDrawdown5y, 1)} />
              <Row left="Mínimo e máximo de 52 semanas" right={`${fmt(stats.low52)} – ${fmt(stats.high52)}`} />
              <Disclosure title="Mais números">
                <Row left="Volatilidade (1 ano)" right={pct(stats.volatility1y)} />
                <Row left="RSI 14" right={stats.rsi14 == null ? '—' : `${stats.rsi14.toFixed(0)} ${stats.rsi14 > 70 ? '(esticado)' : stats.rsi14 < 30 ? '(muito vendido)' : '(neutro)'}`} />
                <Row left="Tendência (médias 50 e 200 dias)" right={stats.trend} />
              </Disclosure>
            </Card>

            <RuleTest candles={closed} kind={data.kind} dividends={data.dividends} />

            <AiChat
              startLabel="Analisar com IA"
              startQuestion="Analisa este ativo para mim."
              quick={QUICK}
              placeholder="Pergunta o que quiseres sobre este ativo"
              intro="Com uma chave da Anthropic, a análise aparece aqui, com notícias recentes."
              firstMessage={(q) => `Dados do ativo (fecho diário):\n${describeForAI(data, data.candles)}\n${ruleText}\n\nContexto da pessoa:\n${userContext()}\n\nPedido: ${q}`}
            />
          </>
        ) : null}
      </ScrollView>

      {data && data.kind !== 'Índice' ? (
        <View style={{ borderTopWidth: 1, borderTopColor: t.rule, backgroundColor: t.bg, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12), gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 10, maxWidth: 680, width: '100%', alignSelf: 'center' }}>
            {held ? (
              <View style={{ flex: 1 }}>
                <Button ghost title={sim ? 'Vender' : 'Registar venda'} onPress={() => trade('venda')} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Button title={sim ? 'Comprar' : 'Registar compra'} onPress={() => trade('compra')} />
            </View>
          </View>
          <Text style={{ color: t.mute, fontSize: 12, textAlign: 'center' }}>{sim ? 'Conta simulada, sem dinheiro real' : 'Só regista. A ordem dás tu na corretora.'}</Text>
        </View>
      ) : null}
    </View>
  );
}
