import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AssetRow, ListRow, openAsset } from '@/components/asset-row';
import { useCandleColors } from '@/components/candles';
import { SettingsIcon } from '@/components/icons';
import { PriceLine } from '@/components/price-line';
import { RiskCard } from '@/components/risk-card';
import { Body, Button, Card, Chips, Disclosure, H3, LinkRow, Row, Segmented } from '@/components/ui';
import { cash, signedPct } from '@/lib/format';
import { todayIso } from '@/lib/input';
import { daySec, eurRate, eurReport, history, OperationMode, periodGain, positions, Serie, simBalance } from '@/lib/portfolio';
import { quantityText } from '@/lib/ticket';
import { useBotRuns } from '@/state/bots';
import { useLive } from '@/state/live';
import { useAllAssets, useFx, useMarketIndex } from '@/state/market';
import { useNames } from '@/state/names';
import { useStore } from '@/state/store';
import { display, useTheme } from '@/theme';

const BENCHMARK = 'VWCE.DE';
const PERIODS = [
  { value: '7', label: '1S' },
  { value: '31', label: '1M' },
  { value: '183', label: '6M' },
  { value: '366', label: '1A' },
  { value: '0', label: 'Máx' },
] as const;
const gainText = (v: number) => (Math.abs(v) < 0.005 ? cash(0, 'EUR') : `${v > 0 ? '+' : '−'}${cash(Math.abs(v), 'EUR')}`);

export default function Carteira() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const { conta } = useLocalSearchParams<{ conta?: string }>();
  useEffect(() => {
    if (conta === 'real' || conta === 'simulada') update({ account: conta });
    // só quando o endereço muda
  }, [conta]);
  const adv = state.advanced;
  const names = useNames();
  const mode = state.account;
  const sim = mode === 'simulada';
  const { data: index, error, reload } = useMarketIndex();
  const { quotes } = useLive();
  const { data: fxData, error: fxError } = useFx();
  const fx: Serie = fxData?.usdPerEur ?? [];
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['value']>('0');
  const [scrub, setScrub] = useState<number | null>(null);
  const [all, setAll] = useState(false);

  const today = todayIso();
  const ops = state.operations.filter((o) => o.mode === mode);
  const prices = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.last]));
  const kinds = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.kind]));
  const ready = !!index && (!!fxData || !!fxError);
  const r = ready ? eurReport(ops, prices, kinds, fx, today) : null;
  const symbols = [...new Set([BENCHMARK, ...ops.map((o) => o.symbol)])];
  const { data: assets } = useAllAssets(ops.length ? (index?.assets ?? []).filter((a) => symbols.includes(a.symbol)).map((a) => a.file) : []);
  const base = useMemo(() => {
    if (!assets || !ready) return [];
    const closes: Record<string, Serie> = Object.fromEntries(assets.map((a) => [a.symbol, a.candles.map((c) => [c[0], c[4]] as [number, number])]));
    return history(state.operations.filter((o) => o.mode === mode), closes, closes[BENCHMARK] ?? [], fxData?.usdPerEur ?? [], today);
  }, [assets, ready, state.operations, mode, fxData, today]);

  // o último ponto acompanha o preço mais recente, para o gráfico acabar no valor que está em cima
  const curve = r && base.length ? [...base.slice(0, -1), { ...base[base.length - 1], value: r.value }] : base;
  const live = ops.some((o) => quotes[o.symbol]);

  const runs = useBotRuns(state.bots);
  const step = !ops.length
    ? ({ n: 1, title: 'Compra a treinar', action: 'Escolher', to: '/simular' } as const)
    : !state.bots.length
      ? ({ n: 2, title: 'Põe bots a investir por ti', action: 'Ver bots', to: '/bot' } as const)
      : state.lastBackup == null
        ? ({ n: 3, title: 'Guarda os teus dados', action: 'Guardar', to: '/copia' } as const)
        : null;
  const balance = simBalance(state.simCash, ops, fx);
  const total = (r?.value ?? 0) + (sim ? balance : 0);
  const shown = period === '0' ? curve : curve.slice(-Number(period) - 1);
  // na conta de treino o dinheiro parado faz parte do total; na real só há registo do que foi investido
  const line = shown.map((p) => (sim ? state.simCash - p.invested + p.value : p.value));
  const upTo = scrub == null ? shown : shown.slice(0, scrub + 1);
  // desde o início, o ponto de partida é antes da primeira compra: assim os custos desse dia também contam
  const fromStart = shown.length === curve.length;
  const g = periodGain(fromStart ? [{ day: 0, value: 0, invested: 0, benchmark: 0 }, ...upTo] : upTo, sim && shown[0] ? state.simCash - (fromStart ? 0 : shown[0].invested) : 0);
  const point = scrub == null ? null : shown[scrub];
  const open = positions(ops).list.filter((p) => p.quantity > 0);
  const weights = Object.fromEntries(open.map((p) => [p.symbol, p.quantity * (prices[p.symbol] ?? 0) * (eurRate(p.currency, daySec(today), fx) ?? 0)]));
  const favorites = (index?.assets ?? []).filter((a) => state.favorites.includes(a.symbol));
  const last = curve[curve.length - 1];
  const vsWorld = last ? last.value - last.benchmark : 0;
  const recent = [...ops].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 24, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Segmented<OperationMode> value={mode} onChange={(account) => update({ account })} options={[{ value: 'simulada', label: 'Treino' }, { value: 'real', label: 'Real' }]} />
          <Pressable onPress={() => router.push('/definicoes')} accessibilityRole="button" accessibilityLabel="Definições" hitSlop={8} style={{ flexDirection: 'row', gap: 6, minHeight: 44, alignItems: 'center' }}>
            <SettingsIcon color={t.ink} size={20} />
            <Text style={{ color: t.ink, fontSize: 14, fontWeight: '600' }}>Definições</Text>
          </Pressable>
        </View>

        <View>
          <Text style={{ color: t.mute, fontSize: 14 }}>{point ? new Date(point.day * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : `${live ? '● Ao vivo · ' : ''}${sim ? 'Dinheiro de treino' : 'O teu dinheiro'}`}</Text>
          <Text accessibilityRole="header" style={{ color: t.ink, fontFamily: display, fontWeight: '700', fontSize: 42, lineHeight: 50, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>{ready ? cash(point ? line[scrub!] : total, 'EUR') : '…'}</Text>
          {shown.length > 1 ? <Text style={{ color: g.gain >= 0 ? col.up : col.down, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{`${gainText(g.gain)}${g.pct == null ? '' : ` (${signedPct(g.pct)})`}`}</Text> : null}
        </View>

        {shown.length > 1 ? (
          <View style={{ gap: 12 }}>
            <PriceLine values={line} onScrub={setScrub} label={`Evolução da carteira, ${shown.length} dias`} />
            <Chips options={adv ? PERIODS : PERIODS.filter((p) => p.value !== '7' && p.value !== '183').map((p) => ({ ...p, label: p.value === '31' ? '1 mês' : p.value === '366' ? '1 ano' : 'Tudo' }))} value={period} onChange={setPeriod} />
          </View>
        ) : null}

        {error && !index ? (
          <Card>
            <H3>Sem cotações</H3>
            <Body mute>Os teus registos estão guardados. Faltam só os preços.</Body>
            <Button ghost title="Tentar outra vez" onPress={reload} />
          </Card>
        ) : null}
        {!index && !error ? <ActivityIndicator color={t.ink} /> : null}

        {sim && step ? (
          <View style={{ backgroundColor: t.surface, borderRadius: 18, padding: 18, gap: 14 }}>
            <View>
              <Text style={{ color: t.mute, fontSize: 13 }}>{`Passo ${step.n} de 3`}</Text>
              <Text style={{ color: t.ink, fontSize: 20, fontWeight: '700' }}>{step.title}</Text>
            </View>
            <Button title={step.action} onPress={() => router.push(step.to)} />
          </View>
        ) : null}

        {sim && state.bots.length ? (
          <Card>
            <H3>Os teus bots</H3>
            <View>
              {state.bots.map((b) => {
                const p = runs?.get(b.id)?.points.at(-1);
                const v = p?.value ?? b.capital;
                return <LinkRow key={b.id} title={b.name} note={`${cash(v, 'EUR')}${p ? ` · ${signedPct((v / b.capital - 1) * 100, 1)}` : ' · começa na próxima sessão'}`} onPress={() => router.push({ pathname: '/bot/[id]', params: { id: b.id } })} />;
              })}
            </View>
          </Card>
        ) : null}

        {ready && !ops.length && !sim ? (
          <Card>
            <H3>Junta o que já compraste</H3>
            <Button title="Juntar" onPress={() => router.push({ pathname: '/nova-operacao', params: { mode } })} />
          </Card>
        ) : null}

        {ready && (open.length || (sim && ops.length)) ? (
          <Card>
            <H3>O que tens</H3>
            <View>
              {open.map((p) => {
                const price = prices[p.symbol];
                const rate = eurRate(p.currency, daySec(today), fx);
                return <ListRow key={p.symbol} symbol={p.symbol} title={names.name(p.symbol, p.name)} note={`${adv ? `${quantityText(p.quantity)} un.` : names.note(p.symbol)}${price != null && rate != null && r && r.value > 0 && open.length > 1 ? ` · ${Math.round((p.quantity * price * rate * 100) / r.value)}%` : ''}`} value={price == null || rate == null ? 'Sem cotação' : cash(p.quantity * price * rate, 'EUR')} change={price == null ? null : (price / p.avgPrice - 1) * 100} onPress={() => openAsset(p.symbol)} />;
              })}
            </View>
            {sim ? <Row left="Por investir" right={cash(balance, 'EUR')} /> : null}
          </Card>
        ) : null}

        {ready && assets && open.length ? <RiskCard assets={assets} weights={weights} fx={fx} today={today} market={BENCHMARK} name={(sym) => names.name(sym, open.find((p) => p.symbol === sym)?.name ?? sym)} advanced={adv} /> : null}

        {favorites.length ? (
          <Card>
            <H3>Favoritos</H3>
            <View>{favorites.map((a) => <AssetRow key={a.symbol} a={a} />)}</View>
          </Card>
        ) : null}

        {adv && r && ops.length ? (
          <Card>
            <H3>Resultado</H3>
            {last ? (
              <Body>{Math.abs(vsWorld) < 1 ? 'Estás praticamente igual a ter posto o mesmo dinheiro, nas mesmas datas, num ETF mundial.' : `Tens ${cash(Math.abs(vsWorld), 'EUR')} ${vsWorld > 0 ? 'a mais' : 'a menos'} do que se tivesses posto o mesmo dinheiro, nas mesmas datas, num ETF mundial (VWCE).`}</Body>
            ) : null}
            <Disclosure title="Ganhos e imposto estimado">
              <Row left="Investido, menos o que já tiraste" right={cash(r.netInvested, 'EUR')} />
              <Row left="Ganho total, antes de imposto" right={gainText(r.gain)} />
              <Row left={`Mais-valias das vendas de ${today.slice(0, 4)}`} right={gainText(r.yearGain)} />
              <Row left="Imposto estimado dessas vendas" right={cash(r.yearTax, 'EUR')} />
              <Row left={r.taxIfSold < -0.005 ? 'Imposto que poupavas se vendesses tudo hoje' : 'Imposto a mais se vendesses tudo hoje'} right={cash(Math.abs(r.taxIfSold), 'EUR')} />
              {r.missing.length ? <Body mute>{`Sem cotação ou câmbio, fora destas contas: ${r.missing.join(', ')}.`}</Body> : null}
              <Body mute>Estimativa a 28%, com a redução por tempo de detenção. Saem primeiro as compras mais antigas. Não trata o englobamento nem inclui dividendos recebidos. Confirma antes de entregares o IRS.</Body>
            </Disclosure>
          </Card>
        ) : null}

        {recent.length && (adv || !sim) ? (
          <Card>
            <H3>Atividade</H3>
            <View>
              {(all ? recent : recent.slice(0, 5)).map((o) => (
                <ListRow key={o.id} symbol={o.symbol} title={names.name(o.symbol, o.name)} note={`${o.side === 'compra' ? 'Compra' : 'Venda'} · ${o.date.split('-').reverse().join('/')}`} value={`${o.side === 'compra' ? '−' : '+'}${cash(o.quantity * o.price + (o.side === 'compra' ? o.fees : -o.fees), o.currency)}`} onPress={() => router.push({ pathname: '/ticket/[id]', params: { id: o.id } })} />
              ))}
            </View>
            {recent.length > 5 && !all ? <Button ghost title={`Ver todas (${recent.length})`} onPress={() => setAll(true)} /> : null}
            <LinkRow title="Registar uma operação passada" onPress={() => router.push({ pathname: '/nova-operacao', params: { mode } })} />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
