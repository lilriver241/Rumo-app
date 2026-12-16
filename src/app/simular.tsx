import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { AssetPicker } from '@/components/asset-picker';
import { useCandleColors } from '@/components/candles';
import { Body, Button, Card, Chips, Disclosure, Fields, NumberField, Row, Segmented, Toggle } from '@/components/ui';
import { parseAmount, todayIso } from '@/lib/input';
import { cash, money, pct, signedPct } from '@/lib/format';
import { OrderCosts, pastScenarios, simulateOrder } from '@/lib/order';
import { daySec, eurRate, newOperationId, Operation, positions, simBalance } from '@/lib/portfolio';
import { quantityText } from '@/lib/ticket';
import { useLive } from '@/state/live';
import { useAsset, useFx, useMarketIndex } from '@/state/market';
import { useNames } from '@/state/names';
import { useStore } from '@/state/store';
import { display, noOutline, useTheme } from '@/theme';

const HORIZONS = [
  { value: '30', label: '1 mês' },
  { value: '182', label: '6 meses' },
  { value: '365', label: '1 ano' },
] as const;

/** Simula uma ordem com custos, mostra o que podia acontecer e cria a operação na conta de treino. Não envia ordens. */
export default function Simular() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const adv = state.advanced;
  const names = useNames();
  const params = useLocalSearchParams<{ symbol?: string; side?: string }>();
  const { data: index, error: indexError, reload } = useMarketIndex();
  const { data: fxData, error: fxError } = useFx();
  const fx = fxData?.usdPerEur ?? [];
  const { quotes } = useLive();
  const [symbol, setSymbol] = useState<string | null>(params.symbol ?? null);
  const [side, setSide] = useState<Operation['side']>(params.side === 'venda' ? 'venda' : 'compra');
  const [by, setBy] = useState<'valor' | 'quantidade'>('valor');
  const [text, setText] = useState('500');
  const [wholeChoice, setWhole] = useState(false);
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]['value']>('365');

  const tradable = index?.assets.filter((a) => a.kind !== 'Índice') ?? [];
  const asset = tradable.find((a) => a.symbol === symbol);
  const { data: full } = useAsset(asset?.file ?? null);
  const past = useMemo(() => (full && full.symbol === symbol ? pastScenarios(full.candles, Number(horizon)) : null), [full, symbol, horizon]);

  const pastYear = useMemo(() => (full && full.symbol === symbol ? pastScenarios(full.candles, 365) : null), [full, symbol]);

  const today = todayIso();
  const rate = asset ? eurRate(asset.currency, daySec(today), fx) : null;
  const sims = state.operations.filter((o) => o.mode === 'simulada');
  const free = simBalance(state.simCash, sims, fx);
  const held = positions(sims).list.find((p) => p.symbol === symbol);
  const buy = side === 'compra';
  const whole = wholeChoice && asset?.kind !== 'Cripto';
  const amount = parseAmount(text) || 0;
  const order = asset && rate ? simulateOrder({ side, by: buy ? by : 'quantidade', amount, price: asset.last, currency: asset.currency, rate, whole: buy && whole, costs: state.orderCosts }) : null;
  const value = order && asset && rate ? order.quantity * asset.last * rate : 0;

  let problem = '';
  if (!asset) problem = 'Escolhe o ativo.';
  else if (rate == null) problem = fxError ? 'Sem câmbio para esta moeda neste momento.' : 'A carregar o câmbio…';
  else if (!(amount > 0)) problem = buy ? 'Escreve quanto queres comprar.' : 'Escreve quantas unidades queres vender.';
  else if (!order) problem = whole ? 'Não chega para uma unidade inteira.' : 'O valor não chega para pagar a comissão.';
  else if (buy && order.totalEur > free + 0.005) problem = `Na conta de treino só tens ${cash(free, 'EUR')}.`;
  else if (!buy && order.quantity > (held?.quantity ?? 0) + 1e-9) problem = held?.quantity ? `Só tens ${quantityText(held.quantity)} na conta de treino.` : 'Ainda não tens este ativo na conta de treino.';
  else if (!buy && order.total <= 0) problem = 'Os custos são maiores do que o valor da venda.';

  useEffect(() => {
    if (params.side === 'venda' && held?.quantity) setText(String(held.quantity).replace('.', ','));
    // só ao abrir
  }, []);

  const changeSide = (s: Operation['side']) => {
    setSide(s);
    setText(s === 'venda' ? (held?.quantity ? String(held.quantity).replace('.', ',') : '') : '500');
    if (s === 'compra') setBy('valor');
  };
  const setCost = (p: Partial<OrderCosts>) => update({ orderCosts: { ...state.orderCosts, ...p } });

  const confirm = () => {
    if (!asset || !order || problem) return;
    const op: Operation = {
      id: newOperationId(),
      date: today,
      symbol: asset.symbol,
      name: asset.name,
      currency: asset.currency,
      side,
      quantity: order.quantity,
      price: order.execPrice,
      fees: order.fees,
      mode: 'simulada',
      costs: { commission: order.commission, fxFee: order.fxFee, spread: order.spreadCost },
    };
    update({ operations: [...state.operations, op] });
    router.replace({ pathname: '/ticket/[id]', params: { id: op.id, novo: '1' } });
  };

  if (!index)
    return (
      <View style={{ padding: 20, gap: 12 }}>
        {indexError ? (
          <>
            <Body>As cotações não abriram.</Body>
            <Button ghost title="Tentar outra vez" onPress={reload} />
          </>
        ) : (
          <ActivityIndicator color={t.brand} />
        )}
      </View>
    );

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <Body mute>{`Tens ${cash(free, 'EUR')} de treino`}</Body>
      {adv || !buy || positions(sims).list.some((p) => p.quantity > 0) ? <Segmented<Operation['side']> value={side} onChange={changeSide} options={[{ value: 'compra', label: 'Comprar' }, { value: 'venda', label: 'Vender' }]} /> : null}
      <AssetPicker
        assets={tradable}
        value={symbol}
        first={[...new Set([...(buy ? [] : positions(sims).list.filter((p) => p.quantity > 0).map((p) => p.symbol)), ...(buy ? state.favorites : [])])]}
        onChange={(s) => {
          setSymbol(s);
          if (!buy) {
            const q = positions(sims).list.find((p) => p.symbol === s)?.quantity;
            setText(q ? String(q).replace('.', ',') : '');
          }
        }}
      />

      {asset ? (
      <Card>
        {buy && adv ? <Chips options={[{ value: 'valor', label: 'Em euros' }, { value: 'quantidade', label: 'Em unidades' }]} value={by} onChange={(b) => { setBy(b); setText(b === 'valor' ? '500' : '1'); }} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: t.brand }}>
          <TextInput value={text} onChangeText={setText} selectTextOnFocus keyboardType="decimal-pad" inputMode="decimal" placeholder="0" placeholderTextColor={t.rule} accessibilityLabel={buy && by === 'valor' ? 'Valor em euros' : 'Número de unidades'} style={[{ flex: 1, minWidth: 0, fontFamily: display, fontWeight: '700', fontSize: 40, color: t.ink, paddingVertical: 4 }, noOutline]} />
          <Text style={{ fontFamily: display, fontWeight: '700', fontSize: buy && by === 'valor' ? 30 : 18, color: t.mute }}>{buy && by === 'valor' ? '€' : 'un.'}</Text>
        </View>
        {buy && by === 'valor' ? <Chips options={['50', '100', '500', '1000'].map((v) => ({ value: v, label: `${v} €` }))} value={text} onChange={setText} /> : null}
        {!buy && held?.quantity ? <Chips options={[{ value: String(held.quantity / 2).replace('.', ','), label: 'Metade' }, { value: String(held.quantity).replace('.', ','), label: 'Tudo' }]} value={text} onChange={setText} /> : null}
      </Card>
      ) : null}

      {order && asset && rate ? (
        <View style={{ gap: 4 }}>
          <Body>{buy ? `Custos: ${cash(order.fees * rate, 'EUR')}` : `Recebes ${cash(order.totalEur, 'EUR')}, já sem ${cash(order.fees * rate, 'EUR')} de custos`}</Body>
          {buy && pastYear ? <Body>{`No pior ano dos últimos 5, ficavas com ${cash(value * (1 + pastYear.worst / 100), 'EUR')}`}</Body> : null}
        </View>
      ) : null}

      {problem && !asset ? null : problem ? <Text accessibilityRole="alert" style={{ color: asset ? t.warn : t.mute, fontSize: 14 }}>{problem}</Text> : <Button title={buy ? `Comprar${asset ? ` ${names.name(asset.symbol, asset.name)}` : ''}` : 'Vender'} onPress={confirm} />}

      {adv ? (
        <>
      <View>
      {order && asset && rate ? (
        <Disclosure title="Custos ao pormenor">
          <Row left="Quantidade" right={quantityText(order.quantity)} />
          <Row left={buy ? 'Preço de compra' : 'Preço de venda'} right={money(order.execPrice, asset.currency)} />
          <Row left="Comissão" right={cash(order.commission * rate, 'EUR')} />
          {asset.currency !== 'EUR' ? <Row left="Custo do câmbio" right={cash(order.fxFee * rate, 'EUR')} /> : null}
          <Row left={buy ? 'Total a pagar' : 'Total a receber'} right={cash(order.totalEur, 'EUR')} strong />
          {buy ? <Body mute>{`Para recuperares os custos de comprar e vender, o preço tem de subir ${pct(order.breakEvenPct, 2)}.`}</Body> : null}
          {!buy && held?.quantity ? <Body mute>{`Ganho face ao teu preço médio: ${cash(order.total - held.avgPrice * order.quantity, asset.currency)}, antes de imposto.`}</Body> : null}
          {buy && asset?.kind !== 'Cripto' ? <Toggle label="Só unidades inteiras (algumas corretoras não deixam comprar frações)" value={wholeChoice} onChange={setWhole} /> : null}
          <Disclosure title="Custos da tua corretora">
            <Fields>
              <NumberField label="Comissão fixa" suffix="€" value={state.orderCosts.commission} onChange={(v) => setCost({ commission: Math.max(0, v) })} />
              <NumberField label="Comissão sobre o valor" suffix="%" value={state.orderCosts.commissionPct} onChange={(v) => setCost({ commissionPct: Math.min(10, Math.max(0, v)) })} />
              <NumberField label="Câmbio" suffix="%" value={state.orderCosts.fxPct} onChange={(v) => setCost({ fxPct: Math.min(10, Math.max(0, v)) })} />
              <NumberField label="Diferença de preço" suffix="%" value={state.orderCosts.spreadPct} onChange={(v) => setCost({ spreadPct: Math.min(10, Math.max(0, v)) })} />
            </Fields>
            <Body mute>Estes valores são hipóteses. Troca-os pelos do preçário da tua corretora.</Body>
          </Disclosure>
        </Disclosure>
      ) : null}

      {buy && order && asset ? (
        <Disclosure title="O que podia acontecer depois">
          <Chips options={HORIZONS} value={horizon} onChange={setHorizon} />
          {past ? (
            <>
              {([['Período mau', past.bad], ['A meio', past.mid], ['Período bom', past.good]] as const).map(([label, r]) => (
                <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.rule }}>
                  <Text style={{ flex: 1, color: t.ink, fontSize: 15 }}>{label}</Text>
                  <Text style={{ color: r >= 0 ? col.up : col.down, fontSize: 14, fontWeight: '600' }}>{signedPct(r, 1)}</Text>
                  <Text style={{ width: 104, textAlign: 'right', color: t.ink, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{cash(value * (1 + r / 100), 'EUR')}</Text>
                </View>
              ))}
              <Body>{`Quem comprou e esperou este tempo acabou a perder em ${pct(past.lossPct, 0)} das vezes. No pior caso ficou com ${cash(value * (1 + past.worst / 100), 'EUR')}.`}</Body>
              <Body mute>{`Contas feitas com todos os dias de compra desde ${new Date(past.from * 1000).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })}. Em 1 de cada 10 foi pior do que o período mau, e em 1 de cada 10 melhor do que o bom. São só cerca de 5 anos e o futuro pode ser pior. Sem dividendos, câmbio nem imposto.`}</Body>
            </>
          ) : (
            <Body mute>{full ? 'Não há histórico suficiente para este prazo.' : 'A carregar o histórico…'}</Body>
          )}
        </Disclosure>
      ) : null}

      </View>
      <Body mute>{`${asset && quotes[asset.symbol] ? `Preço ao vivo (${quotes[asset.symbol].source})` : `Preço recolhido a ${new Date(index.updatedAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}. O Rumo não envia ordens a nenhuma corretora.`}</Body>
        </>
      ) : null}
    </ScrollView>
  );
}
