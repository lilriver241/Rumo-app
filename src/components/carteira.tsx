import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCandleColors } from '@/components/candles';
import { LineChart } from '@/components/charts';
import { Body, Button, Card, Disclosure, Fields, H3, NumberField, Row, Segmented } from '@/components/ui';
import { todayIso } from '@/lib/budget';
import { cash, eur, money, signedPct } from '@/lib/format';
import { eurReport, history, OperationMode, positions, Serie, simBalance } from '@/lib/portfolio';
import { useAllAssets, useFx, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

const BENCHMARK = 'VWCE.DE';
const shortDay = (s: number) => new Date(s * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });

const qty = (v: number) => new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 8 }).format(v);
/** Avisa quando há operações que ainda não estão em nenhuma cópia (o identificador começa pela hora do registo). */
function backupNote(last: string | null, ops: { id: string }[]): string {
  if (!last) return ops.length ? 'Ainda não guardaste nenhuma. Se limpares o browser ou trocares de telemóvel, perdes os registos.' : 'Guarda os teus dados num ficheiro teu.';
  const n = ops.filter((o) => Number(o.id.split('-')[0]) > Date.parse(last)).length;
  const when = new Date(last).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });
  return n ? `Última cópia a ${when}. ${n === 1 ? 'Há 1 operação nova' : `Há ${n} operações novas`} desde então.` : `Última cópia a ${when}. As operações estão todas lá.`;
}

const gainText = (v: number, cur: string) => (Math.abs(v) < 0.005 ? cash(0, cur) : `${v > 0 ? '+' : '−'}${cash(Math.abs(v), cur)}`);

export function Carteira({ conta }: { conta?: OperationMode }) {
  const t = useTheme();
  const col = useCandleColors();
  const { state, update } = useStore();
  const { data: index } = useMarketIndex();
  const [mode, setMode] = useState<OperationMode>(conta ?? 'real');
  useEffect(() => {
    if (conta) setMode(conta);
  }, [conta]);
  const [removing, setRemoving] = useState<string | null>(null);
  const [warn, setWarn] = useState('');

  const ops = state.operations.filter((o) => o.mode === mode);
  const { list } = positions(ops);
  const prices = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.last]));
  const kinds = Object.fromEntries((index?.assets ?? []).map((a) => [a.symbol, a.kind]));
  const { data: fxData, error: fxError } = useFx();
  const fx: Serie = fxData?.usdPerEur ?? [];
  const today = todayIso();
  const ready = !!index && (!!fxData || !!fxError);
  const r = ready && ops.length ? eurReport(ops, prices, kinds, fx, today) : null;
  const symbols = [...new Set([BENCHMARK, ...ops.map((o) => o.symbol)])];
  const { data: assets } = useAllAssets(ops.length ? (index?.assets ?? []).filter((a) => symbols.includes(a.symbol)).map((a) => a.file) : []);
  const curve = useMemo(() => {
    if (!assets || !ready) return [];
    const closes: Record<string, Serie> = Object.fromEntries(assets.map((a) => [a.symbol, a.candles.map((c) => [c[0], c[4]] as [number, number])]));
    return history(state.operations.filter((o) => o.mode === mode), closes, closes[BENCHMARK] ?? [], fxData?.usdPerEur ?? [], today);
  }, [assets, ready, state.operations, mode, fxData, today]);
  const lastPoint = curve[curve.length - 1];
  const step = Math.max(1, Math.floor(curve.length / 200));
  const points = curve.filter((_, i) => i % step === 0 || i === curve.length - 1);
  const balance = simBalance(state.simCash, ops, fx);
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
      {mode === 'simulada' ? <Button title="Simular compra ou venda" onPress={() => router.push('/simular')} /> : null}
      <Button ghost={mode === 'simulada'} title={mode === 'simulada' ? 'Registar uma operação passada' : 'Registar operação'} onPress={() => router.push({ pathname: '/nova-operacao', params: { mode } })} />

      {ops.length === 0 ? (
        <Card>
          <H3>Ainda sem operações</H3>
          <Body mute>Quando registares a primeira, vês aqui o valor atual, o preço médio e o ganho ou perda.</Body>
        </Card>
      ) : null}

      {mode === 'simulada' && ready ? (
        <Card>
          <Row left="Dinheiro disponível" right={cash(balance, 'EUR')} strong />
          <Row left="Conta simulada, no total" right={cash(balance + (r?.value ?? 0), 'EUR')} />
          <Disclosure title="Dinheiro inicial e recomeçar">
            <Fields>
              <NumberField label="Começar com" suffix="€" value={state.simCash} onChange={(v) => update({ simCash: Math.max(0, v) })} />
            </Fields>
            {ops.length ? (
              <Button
                ghost
                title={removing === 'conta' ? 'Confirmar: apagar as operações simuladas' : 'Recomeçar a conta simulada'}
                onPress={() => {
                  if (removing !== 'conta') return setRemoving('conta');
                  setRemoving(null);
                  update({ operations: state.operations.filter((o) => o.mode !== 'simulada') });
                }}
              />
            ) : null}
          </Disclosure>
        </Card>
      ) : null}

      {r ? (
        <Card>
          <H3>A tua carteira em euros</H3>
          <Row left="Valor atual" right={cash(r.value, 'EUR')} strong />
          <Row left="Puseste, menos o que já tiraste" right={cash(r.netInvested, 'EUR')} />
          <Row left="Ganho total, antes de imposto" right={gainText(r.gain, 'EUR')} />
          <Row left={`Mais-valias das vendas de ${today.slice(0, 4)}`} right={gainText(r.yearGain, 'EUR')} />
          <Row left={`Imposto estimado dessas vendas`} right={cash(r.yearTax, 'EUR')} />
          <Row left={r.taxIfSold < -0.005 ? 'Imposto que poupavas se vendesses tudo hoje' : 'Imposto a mais se vendesses tudo hoje'} right={cash(Math.abs(r.taxIfSold), 'EUR')} />
          {r.missing.length ? <Body mute>{`Sem cotação ou câmbio, fora destas contas: ${r.missing.join(', ')}.`}</Body> : null}
          <Body mute>Câmbio do dia de cada operação e o mais recente para o valor atual. Dividendos que tenhas recebido não estão incluídos.</Body>
        </Card>
      ) : null}

      {points.length > 2 && lastPoint ? (
        <Card>
          <H3>Evolução</H3>
          <Body>
            {(() => {
              const d = lastPoint.value - lastPoint.benchmark;
              if (Math.abs(d) < 1) return 'Estás praticamente igual a ter posto o mesmo dinheiro, nas mesmas datas, num ETF mundial.';
              return `Tens ${cash(Math.abs(d), 'EUR')} ${d > 0 ? 'a mais' : 'a menos'} do que se tivesses posto o mesmo dinheiro, nas mesmas datas, num ETF mundial (VWCE).`;
            })()}
          </Body>
          <LineChart
            height={220}
            series={[
              { label: 'ETF mundial', values: points.map((x) => Math.max(0, x.benchmark)), color: t.mute, dashed: true },
              { label: 'Tu', values: points.map((x) => x.value), color: t.brand },
            ]}
            xLabels={[
              { index: 0, label: shortDay(points[0].day) },
              { index: points.length - 1, label: shortDay(lastPoint.day) },
            ]}
            yFormat={(v) => eur(v)}
          />
        </Card>
      ) : null}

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
              <Pressable onPress={() => router.push({ pathname: '/ticket/[id]', params: { id: o.id } })} accessibilityRole="button" accessibilityLabel={`Ver ticket: ${o.side} de ${o.name}`} style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: t.ink, fontSize: 14, fontWeight: '600' }}>{`${o.side === 'compra' ? 'Compra' : 'Venda'} · ${o.name}`}</Text>
                <Text style={{ color: t.mute, fontSize: 12 }}>{`${o.date.split('-').reverse().join('/')} · ${qty(o.quantity)} a ${money(o.price, o.currency)}${o.fees ? ` · custos ${cash(o.fees, o.currency)}` : ''}`}</Text>
              <Text style={{ color: t.brand, fontSize: 12, fontWeight: '600' }}>Ver ticket ›</Text>
              </Pressable>
              <Pressable onPress={() => (removing === o.id ? remove(o.id) : setRemoving(o.id))} accessibilityRole="button" accessibilityLabel={removing === o.id ? 'Confirmar apagar' : `Apagar ${o.side} de ${o.name}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text style={{ color: removing === o.id ? t.warn : t.mute, fontWeight: '600', fontSize: 13 }}>{removing === o.id ? 'Confirmar' : 'Apagar'}</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
      <Card>
        <H3>Cópia de segurança</H3>
        <Body mute>{backupNote(state.lastBackup, state.operations)}</Body>
        <Button ghost title="Guardar ou repor cópia" onPress={() => router.push('/copia')} />
      </Card>
      <Body mute>O imposto é uma estimativa a 28%, com a redução por tempo de detenção e a saírem primeiro as compras mais antigas. Não trata o englobamento. Confirma antes de entregares o IRS. Os registos ficam só neste dispositivo.</Body>
    </>
  );
}
