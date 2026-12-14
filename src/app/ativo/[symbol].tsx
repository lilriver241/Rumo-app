import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CandleChart, useCandleColors } from '@/components/candles';
import { RichText } from '@/components/rich';
import { Body, Card, H3, Row } from '@/components/ui';
import { aiErrorMessage, askClaude, ChatMessage } from '@/lib/ai';
import { simulateMortgage } from '@/lib/credit';
import { eur, money, signedPct } from '@/lib/format';
import { assetStats, describeForAI, Range, RANGES, rsi, sliceRange, sma, toWeekly } from '@/lib/market';
import { goalStatus } from '@/lib/plan';
import { useAsset } from '@/state/market';
import { useApiKey } from '@/state/secrets';
import { useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} onPress={() => onChange(o)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingHorizontal: 12, minHeight: 34, justifyContent: 'center', borderRadius: 17, backgroundColor: on ? t.brand : 'transparent', borderWidth: 1, borderColor: on ? t.brand : t.rule }}>
            <Text style={{ color: on ? t.bg : t.ink, fontWeight: '600', fontSize: 13 }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const QUICK = ['Serve para o dinheiro da entrada da casa?', 'Quanto poderia perder num ano mau?', 'Há alternativa mais diversificada ou barata?'];

type Turn = { role: 'user' | 'assistant'; text: string };

export default function Ativo() {
  const t = useTheme();
  const col = useCandleColors();
  const { symbol, file } = useLocalSearchParams<{ symbol: string; file?: string }>();
  const fileName = file ?? `${String(symbol).replace(/[^A-Za-z0-9.-]/g, '_')}.json`;
  const { data, error, loading } = useAsset(fileName);
  const { state } = useStore();
  const { key } = useApiKey();
  const [range, setRange] = useState<Range>('6M');
  const [mode, setMode] = useState<'velas' | 'linha'>('velas');

  const [turns, setTurns] = useState<Turn[]>([]);
  const [convo, setConvo] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const abort = useRef<AbortController | null>(null);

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

  const stats = useMemo(() => (data ? assetStats(data.candles) : null), [data]);
  const fmt = (v: number) => money(v, data?.currency ?? 'EUR');

  const userContext = () => {
    const m = simulateMortgage(state.mortgage);
    const house = goalStatus({ id: 'casa', name: 'Entrada e custos da casa', target: m.cashTotal, saved: state.saved, monthly: state.monthlySaving });
    const goals = state.goals.map(goalStatus);
    return [
      `Rendimento líquido mensal: ${eur(state.income)}. Poupa cerca de ${eur(state.monthlySaving)} por mês para a casa.`,
      `Meta da casa: precisa de ${eur(house.target)} (entrada e custos), tem ${eur(house.saved)}; ${house.months === 0 ? 'já tem o valor' : Number.isFinite(house.months) ? `faltam cerca de ${house.months} meses` : 'sem data prevista'}.`,
      ...goals.map((g) => `Meta "${g.name}": ${eur(g.saved)} de ${eur(g.target)}.`),
      state.idleCash ? `Dinheiro parado na conta: ${eur(state.idleCash)}.` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const send = async (question: string) => {
    if (!key || !data || busy) return;
    const first = convo.length === 0;
    const content = first
      ? `Dados do ativo (fecho diário):\n${describeForAI(data, data.candles)}\n\nContexto da pessoa:\n${userContext()}\n\nPedido: ${question}`
      : question;
    const next: ChatMessage[] = [...convo, { role: 'user', content }];
    setTurns((x) => [...x, { role: 'user', text: question }, { role: 'assistant', text: '' }]);
    setBusy(true);
    setDraft('');
    abort.current = new AbortController();
    const setLast = (text: string) => setTurns((x) => [...x.slice(0, -1), { role: 'assistant', text }]);
    try {
      const res = await askClaude({ apiKey: key, messages: next, onText: setLast, signal: abort.current.signal });
      setLast(res.text);
      setConvo(res.messages);
    } catch (e) {
      setLast(aiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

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
            </View>

            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Chips options={RANGES} value={range} onChange={setRange} />
                <Chips options={['velas', 'linha'] as const} value={mode} onChange={setMode} />
              </View>
              <CandleChart candles={view.candles} ma1={view.ma1} ma2={view.ma2} rsi={view.rsi} maLabels={view.labels} format={fmt} mode={mode} />
              <Body mute>Toca e arrasta no gráfico para ver cada dia. Linhas amarela e azul: médias móveis.</Body>
            </Card>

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

            <Card>
              <H3>Assistente de IA</H3>
              {!key ? (
                <>
                  <Body mute>Liga a IA com a tua chave da Anthropic para teres uma análise deste ativo, com notícias recentes e ligada às tuas metas.</Body>
                  <Pressable onPress={() => router.push('/ia')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                    <Text style={{ color: t.brand, fontWeight: '600' }}>Configurar IA ›</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  {turns.length === 0 ? (
                    <Pressable onPress={() => send('Analisa este ativo para mim.')} accessibilityRole="button" style={{ backgroundColor: t.brand, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: t.bg, fontWeight: '700', fontSize: 16 }}>✦ Analisar com IA</Text>
                    </Pressable>
                  ) : null}
                  {turns.map((m, i) =>
                    m.role === 'user' ? (
                      <View key={i} style={{ alignSelf: 'flex-end', backgroundColor: t.brand, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '85%' }}>
                        <Text style={{ color: t.bg, fontSize: 15 }}>{m.text}</Text>
                      </View>
                    ) : (
                      <View key={i}>{m.text ? <RichText text={m.text} /> : <ActivityIndicator color={t.brand} style={{ alignSelf: 'flex-start' }} />}</View>
                    ),
                  )}
                  {busy ? (
                    <Pressable onPress={() => abort.current?.abort()} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}>
                      <Text style={{ color: t.mute, fontWeight: '600' }}>Parar</Text>
                    </Pressable>
                  ) : null}
                  {!busy ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {QUICK.map((q) => (
                        <Pressable key={q} onPress={() => send(q)} accessibilityRole="button" style={{ borderWidth: 1, borderColor: t.rule, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                          <Text style={{ color: t.ink, fontSize: 13 }}>{q}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                    <TextInput
                      value={draft}
                      onChangeText={setDraft}
                      placeholder="Pergunta o que quiseres sobre este ativo"
                      placeholderTextColor={t.mute}
                      multiline
                      editable={!busy}
                      accessibilityLabel="Pergunta à IA"
                      style={[{ flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: t.rule, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: t.ink }, noOutline]}
                    />
                    <Pressable onPress={() => draft.trim() && send(draft.trim())} disabled={busy || !draft.trim()} accessibilityRole="button" accessibilityLabel="Enviar" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: busy || !draft.trim() ? t.rule : t.brand, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: t.bg, fontSize: 20, fontWeight: '700' }}>↑</Text>
                    </Pressable>
                  </View>
                  <Text style={{ color: t.mute, fontSize: 12 }}>Análise educativa feita por IA a partir de dados passados e notícias. Pode errar e não é uma recomendação de compra ou venda.</Text>
                </>
              )}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </>
  );
}
