import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { Body, Button, Row } from '@/components/ui';
import { cash, money, signedPct } from '@/lib/format';
import { daySec, eurRate, positions } from '@/lib/portfolio';
import { quantityText, ticketNumber, ticketText, ticketTotal } from '@/lib/ticket';
import { shareText } from '@/state/backup-file';
import { useFx, useMarketIndex } from '@/state/market';
import { useNames } from '@/state/names';
import { useStore } from '@/state/store';
import { display, useTheme } from '@/theme';

/** Linha picotada com os recortes de lado, como num talão. */
function Perforation() {
  const t = useTheme();
  const notch = { width: 20, height: 20, borderRadius: 10, backgroundColor: t.bg, borderWidth: 1, borderColor: t.rule };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -11, marginVertical: 4 }}>
      <View style={notch} />
      <View style={{ flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: t.rule }} />
      <View style={notch} />
    </View>
  );
}

export default function Ticket() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const adv = state.advanced;
  const names = useNames();
  const [ask, setAsk] = useState(false);
  const { id, novo } = useLocalSearchParams<{ id: string; novo?: string }>();
  const { data: index } = useMarketIndex();
  const { data: fxData } = useFx();
  const [msg, setMsg] = useState('');
  const o = state.operations.find((x) => x.id === id);

  if (!o)
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Body>Esta operação já não existe.</Body>
        <Button title="Ir para o início" onPress={() => router.dismissTo('/')} />
      </View>
    );

  const sim = o.mode === 'simulada';
  const buy = o.side === 'compra';
  const rate = eurRate(o.currency, daySec(o.date), fxData?.usdPerEur ?? []);
  const total = ticketTotal(o);
  const totalEur = rate == null ? null : total * rate;
  const now = index?.assets.find((a) => a.symbol === o.symbol)?.last;
  const move = now == null ? null : (now / o.price - 1) * 100;
  const held = positions(state.operations.filter((x) => x.mode === o.mode)).list.find((p) => p.symbol === o.symbol)?.quantity ?? 0;

  const remove = () => {
    if (!ask) return setAsk(true);
    setAsk(false);
    const rest = state.operations.filter((x) => x.id !== o.id);
    if (positions(rest.filter((x) => x.mode === o.mode)).error) return setMsg('Não dá para apagar esta compra: há uma venda que depende dela. Apaga primeiro a venda.');
    update({ operations: rest });
    router.dismissTo({ pathname: '/', params: { conta: o.mode } });
  };

  const share = async () => {
    const r = await shareText(ticketText(o, totalEur));
    setMsg(r === 'copiado' ? 'Texto copiado.' : r === 'falhou' ? 'Não consegui partilhar neste dispositivo.' : '');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
      {adv ? null : (
        <View style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
          <View accessible={false} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
            <Text style={{ color: t.bg, fontSize: 30, fontWeight: '700' }}>✓</Text>
          </View>
          <Text accessibilityRole={novo ? 'alert' : undefined} style={{ color: t.mute, fontSize: 16 }}>{buy ? 'Compraste' : 'Vendeste'}</Text>
          <Text accessibilityRole="header" style={{ color: t.ink, fontFamily: display, fontSize: 28, fontWeight: '700', textAlign: 'center' }}>{names.name(o.symbol, o.name)}</Text>
          <Text style={{ color: t.ink, fontSize: 20, fontWeight: '600' }}>{totalEur == null ? cash(total, o.currency) : cash(totalEur, 'EUR')}</Text>
          <Text style={{ color: t.mute, fontSize: 13 }}>{sim ? 'Dinheiro de treino' : 'Registo teu'}</Text>
        </View>
      )}
      {adv ? (
        <>
      {novo ? <Text accessibilityRole="alert" style={{ color: t.brand, fontSize: 16, fontWeight: '600' }}>{sim ? `${buy ? 'Compra feita' : 'Venda feita'}` : 'Registado'}</Text> : null}
      <View style={{ borderWidth: 1, borderColor: t.rule, borderRadius: 16, overflow: 'hidden', backgroundColor: t.surface }}>
        <View style={{ backgroundColor: sim ? t.warn : t.brandBg, paddingVertical: 8, paddingHorizontal: 18 }}>
          <Text style={{ color: sim ? t.bg : t.onBrand, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>{sim ? 'Treino, sem dinheiro real' : 'Registo pessoal'}</Text>
        </View>
        <View style={{ padding: 20, gap: 6 }}>
          <Text style={{ color: t.mute, fontSize: 14 }}>{buy ? 'Compra' : 'Venda'}</Text>
          <Text accessibilityRole="header" style={{ color: t.ink, fontFamily: display, fontWeight: '700', fontSize: 26, lineHeight: 30 }}>{o.name}</Text>
          <Text style={{ color: t.mute, fontSize: 13 }}>{`${o.symbol} · ${o.date.split('-').reverse().join('/')}`}</Text>
        </View>
        <View style={{ paddingHorizontal: 10, overflow: 'hidden' }}>
          <Perforation />
        </View>
        <View style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
          <Row left="Quantidade" right={quantityText(o.quantity)} />
          <Row left="Preço por unidade" right={money(o.price, o.currency)} />
          <Row left="Valor" right={cash(o.quantity * o.price, o.currency)} />
          {o.costs ? (
            <>
              <Row left="Comissão" right={cash(o.costs.commission, o.currency)} />
              {o.costs.fxFee ? <Row left="Custo do câmbio" right={cash(o.costs.fxFee, o.currency)} /> : null}
            </>
          ) : (
            <Row left="Comissão" right={cash(o.fees, o.currency)} />
          )}
          <Row left={buy ? 'Total pago' : 'Total recebido'} right={cash(total, o.currency)} strong />
          {o.currency !== 'EUR' ? <Row left="Em euros, ao câmbio desse dia" right={totalEur == null ? '—' : cash(totalEur, 'EUR')} /> : null}
        </View>
        <View style={{ paddingHorizontal: 10, overflow: 'hidden' }}>
          <Perforation />
        </View>
        <View style={{ padding: 20, gap: 4, alignItems: 'center' }}>
          {move != null && now != null ? (
            <>
              <Text style={{ color: t.mute, fontSize: 13 }}>{`Preço agora: ${money(now, o.currency)}`}</Text>
              <Text style={{ color: move >= 0 ? col.up : col.down, fontSize: 22, fontWeight: '700' }}>{signedPct(move, 2)}</Text>
              <Text style={{ color: t.mute, fontSize: 12 }}>{buy ? 'desde que compraste' : 'desde que vendeste'}</Text>
            </>
          ) : null}
          <Text style={{ color: t.ink, fontSize: 13, marginTop: 8, fontVariant: ['tabular-nums'] }}>{`N.º ${ticketNumber(o)}`}</Text>
          <Text style={{ color: t.mute, fontSize: 12, textAlign: 'center' }}>Não é de uma corretora</Text>
        </View>
      </View>
        </>
      ) : null}

      <Button title="Ver o que tenho" onPress={() => router.dismissTo({ pathname: '/', params: { conta: o.mode } })} />
      {held > 0 && (adv || !novo) ? <Button ghost title={sim ? 'Vender' : 'Registar venda'} onPress={() => (sim ? router.push({ pathname: '/simular', params: { symbol: o.symbol, side: 'venda' } }) : router.push({ pathname: '/nova-operacao', params: { symbol: o.symbol, side: 'venda', mode: o.mode } }))} /> : null}
      {adv ? <Button ghost title="Partilhar" onPress={share} /> : null}
      {msg ? <Body mute>{msg}</Body> : null}
      <Button ghost title={ask ? 'Confirmar' : novo && !adv ? 'Anular' : 'Apagar'} onPress={remove} />
    </ScrollView>
  );
}
