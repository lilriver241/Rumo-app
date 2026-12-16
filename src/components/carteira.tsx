import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { Body, Button, Card, H3, Row, Segmented } from '@/components/ui';
import { cash, money, signedPct } from '@/lib/format';
import { OperationMode, positions, totals } from '@/lib/portfolio';
import { useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

const qty = (v: number) => new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 8 }).format(v);
const gainText = (v: number, cur: string) => (Math.abs(v) < 0.005 ? cash(0, cur) : `${v > 0 ? '+' : '−'}${cash(Math.abs(v), cur)}`);

export function Carteira() {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const { data: index } = useMarketIndex();
  const [mode, setMode] = useState<OperationMode>('real');
  const [removing, setRemoving] = useState<string | null>(null);
  const [warn, setWarn] = useState('');

  const ops = state.operations.filter((o) => o.mode === mode);
  const { list } = positions(ops);
  const prices = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.last]));
  const tot = totals(list, prices);
  const open = list.filter((p) => p.quantity > 0);

  const remove = (id: string) => {
    const rest = state.operations.filter((o) => o.id !== id);
    const { error } = positions(rest.filter((o) => o.mode === mode));
    setRemoving(null);
    if (error) return setWarn('Não dá para apagar esta compra: há uma venda que depende dela. Apaga primeiro a venda.');
    setWarn('');
    update({ operations: rest });
  };

  return (
    <>
      <Segmented<OperationMode>
        value={mode}
        onChange={(m) => {
          setMode(m);
          setWarn('');
          setRemoving(null);
        }}
        options={[
          { value: 'real', label: 'Real' },
          { value: 'simulada', label: 'Simulada' },
        ]}
      />
      <Body mute>{mode === 'real' ? 'O que compraste e vendeste na tua corretora, registado à mão.' : 'Operações a fingir, para testares uma regra sem gastar dinheiro.'}</Body>
      <Button title="Registar operação" onPress={() => router.push({ pathname: '/nova-operacao', params: { mode } })} />

      {ops.length === 0 ? (
        <Card>
          <H3>Ainda sem operações</H3>
          <Body mute>Quando registares a primeira, vês aqui o valor atual, o preço médio e o ganho ou perda.</Body>
        </Card>
      ) : null}

      {tot.map((x) => (
        <Card key={x.currency}>
          <H3>{`Total em ${x.currency}`}</H3>
          <Row left="Valor atual" right={cash(x.value, x.currency)} strong />
          <Row left="Custo, com comissões" right={cash(x.cost, x.currency)} />
          <Row left="Ganho por fechar" right={x.cost ? `${gainText(x.gain, x.currency)} (${signedPct((x.gain / x.cost) * 100, 1)})` : cash(0, x.currency)} />
          <Row left="Ganho já fechado" right={gainText(x.realized, x.currency)} />
          {x.missing ? <Body mute>{`${x.missing} ${x.missing === 1 ? 'posição sem cotação não entra' : 'posições sem cotação não entram'} no valor nem no ganho.`}</Body> : null}
        </Card>
      ))}

      {open.length ? (
        <Card>
          <H3>Posições</H3>
          {open.map((p) => {
            const price = prices[p.symbol];
            const g = price == null ? null : (price / p.avgPrice - 1) * 100;
            return (
              <Pressable key={p.symbol} onPress={() => router.push({ pathname: '/ativo/[symbol]', params: { symbol: p.symbol } })} accessibilityRole="button" style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.rule }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{p.name}</Text>
                  <Text style={{ color: t.mute, fontSize: 12 }}>{`${qty(p.quantity)} a ${money(p.avgPrice, p.currency)} em média`}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{price == null ? 'Sem cotação' : cash(p.quantity * price, p.currency)}</Text>
                  {g != null ? <Text style={{ color: g >= 0 ? col.up : col.down, fontSize: 12, fontWeight: '600' }}>{signedPct(g, 1)}</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : null}

      {ops.length ? (
        <Card>
          <H3>Operações</H3>
          {warn ? <Text style={{ color: t.warn, fontSize: 14 }}>{warn}</Text> : null}
          {[...ops].sort((a, b) => b.date.localeCompare(a.date)).map((o) => (
            <View key={o.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: t.rule }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: t.ink, fontSize: 14, fontWeight: '600' }}>{`${o.side === 'compra' ? 'Compra' : 'Venda'} · ${o.name}`}</Text>
                <Text style={{ color: t.mute, fontSize: 12 }}>{`${o.date.split('-').reverse().join('/')} · ${qty(o.quantity)} a ${money(o.price, o.currency)}${o.fees ? ` · comissão ${cash(o.fees, o.currency)}` : ''}`}</Text>
              </View>
              <Pressable onPress={() => (removing === o.id ? remove(o.id) : setRemoving(o.id))} accessibilityRole="button" accessibilityLabel={removing === o.id ? 'Confirmar apagar' : `Apagar ${o.side} de ${o.name}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text style={{ color: removing === o.id ? t.warn : t.mute, fontWeight: '600', fontSize: 13 }}>{removing === o.id ? 'Confirmar' : 'Apagar'}</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
      <Body mute>Os ganhos usam o preço médio e não servem para o IRS, que segue a ordem das compras. Os registos ficam só neste dispositivo.</Body>
    </>
  );
}
