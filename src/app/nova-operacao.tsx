import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AssetPicker } from '@/components/asset-picker';
import { Body, Button, Segmented } from '@/components/ui';
import { parseAmount, parseDate, todayIso } from '@/lib/input';
import { cash, money } from '@/lib/format';
import { daySec, eurRate, newOperationId, Operation, OperationMode, positions, simBalance } from '@/lib/portfolio';
import { useAsset, useFx, useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

function Field({ label, value, onChange, placeholder, numeric = true }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 140, gap: 6 }}>
      <Text style={{ color: t.ink, fontSize: 14, fontWeight: '500' }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.mute}
        accessibilityLabel={label}
        {...(numeric ? { keyboardType: 'decimal-pad' as const, inputMode: 'decimal' as const } : {})}
        style={[{ borderWidth: 1, borderColor: t.rule, borderRadius: 10, paddingHorizontal: 12, minHeight: 48, fontSize: 16, color: t.ink }, noOutline]}
      />
    </View>
  );
}

/** Rejeita datas que não existem, como 31/02. */
const isRealDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d));
  return x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
};

/** Regista uma operação já feita na corretora (ou simulada). Não envia ordens. */
export default function NovaOperacao() {
  const t = useTheme();
  const { state, update } = useStore();
  const params = useLocalSearchParams<{ symbol?: string; side?: string; mode?: string; signal?: string; qty?: string }>();
  const { data: index } = useMarketIndex();
  const [symbol, setSymbol] = useState<string | null>(params.symbol ?? null);
  const [side, setSide] = useState<Operation['side']>(params.side === 'venda' ? 'venda' : 'compra');
  const [mode, setMode] = useState<OperationMode>(params.mode === 'simulada' ? 'simulada' : 'real');
  const [qty, setQty] = useState(params.qty ? params.qty.replace('.', ',') : '');
  const [price, setPrice] = useState('');
  const [fees, setFees] = useState('');
  const [date, setDate] = useState(todayIso().split('-').reverse().join('/'));
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState('');

  const asset = index?.assets.find((a) => a.symbol === symbol);
  const { data: full } = useAsset(asset?.file ?? null);
  const { data: fxData } = useFx();
  const fx = fxData?.usdPerEur ?? [];
  const isoDate = parseDate(date);
  // sessão desse dia ou a anterior, para propor o preço e apanhar enganos
  const candle = full && full.symbol === symbol && isoDate && isRealDate(isoDate) ? full.candles.filter((c) => c[0] < daySec(isoDate) + 86400).at(-1) : undefined;
  const n = (s: string) => {
    const v = parseAmount(s);
    return Number.isFinite(v) ? v : 0;
  };
  const total = n(qty) * n(price) + (side === 'compra' ? n(fees) : -n(fees));

  const save = () => {
    const iso = parseDate(date);
    if (!asset) return setError('Escolhe o ativo.');
    if (n(qty) <= 0) return setError('Escreve a quantidade.');
    if (n(price) <= 0) return setError('Escreve o preço por unidade.');
    if (n(fees) < 0) return setError('A comissão não pode ser negativa.');
    if (!iso || !isRealDate(iso)) return setError('Escreve a data como 31/12/2026.');
    if (iso > todayIso()) return setError('A data não pode ser no futuro.');
    const op: Operation = { id: newOperationId(), date: iso, symbol: asset.symbol, name: asset.name, currency: asset.currency, side, quantity: n(qty), price: n(price), fees: n(fees), mode };
    const operations = [...state.operations, op];
    const oddKey = `${op.symbol}|${op.date}|${op.price}`;
    if (candle && (op.price > candle[2] * 1.1 || op.price < candle[3] * 0.9) && confirmed !== oddKey) {
      setConfirmed(oddKey);
      return setError(`Nessa data o preço andou entre ${money(candle[3], asset.currency)} e ${money(candle[2], asset.currency)}. Se o teu está certo, toca outra vez em Guardar.`);
    }
    if (mode === 'simulada' && side === 'compra') {
      const rate = eurRate(asset.currency, daySec(iso), fx);
      if (rate == null) return setError('Ainda não tenho o câmbio para esta moeda. Tenta daqui a pouco.');
      const free = simBalance(state.simCash, state.operations.filter((o) => o.mode === 'simulada'), fx);
      if (total * rate > free + 0.005) return setError(`Na conta de treino só tens ${cash(free, 'EUR')} e esta compra custa ${cash(total * rate, 'EUR')}.`);
    }
    const check = positions(operations.filter((o) => o.mode === mode));
    if (check.error) return setError(`${check.error} Confirma a quantidade, a data ou se falta registar uma compra.`);
    update({ operations, ...(params.signal ? { signalDecisions: { ...state.signalDecisions, [params.signal]: 'segui' as const } } : {}) });
    router.replace({ pathname: '/ticket/[id]', params: { id: op.id, novo: '1' } });
  };

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Body mute>{mode === 'real' ? 'Escreve aqui o que já compraste ou vendeste na corretora.' : 'Escreve aqui uma compra ou venda passada da conta de treino.'}</Body>
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
          <Segmented<Operation['side']> value={side} onChange={setSide} options={[{ value: 'compra', label: 'Compra' }, { value: 'venda', label: 'Venda' }]} />
          <Segmented<OperationMode> value={mode} onChange={setMode} options={[{ value: 'real', label: 'Real' }, { value: 'simulada', label: 'Treino' }]} />
        </View>
        {index ? <AssetPicker assets={index.assets.filter((a) => a.kind !== 'Índice')} value={symbol} onChange={setSymbol} first={state.favorites} /> : <Body mute>À espera das cotações…</Body>}
        {asset ? (
          <>
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
          <Field label="Quantidade" value={qty} onChange={setQty} placeholder="ex.: 2,5" />
          <Field label={`Preço por unidade${asset ? ` (${asset.currency})` : ''}`} value={price} onChange={setPrice} placeholder={asset ? `último: ${String(asset.last).replace('.', ',')}` : 'ex.: 120,40'} />
          <Field label={`Comissão${asset ? ` (${asset.currency})` : ''}`} value={fees} onChange={setFees} placeholder="0" />
          <Field label="Data" value={date} onChange={setDate} placeholder="31/12/2026" numeric={false} />
        </View>
        {candle && asset ? <Button ghost title={`Usar o fecho de ${new Date(candle[0] * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })}: ${money(candle[4], asset.currency)}`} onPress={() => setPrice(String(candle[4]).replace('.', ','))} /> : null}
        {asset && n(qty) > 0 && n(price) > 0 ? <Body>{`${side === 'compra' ? 'Total pago' : 'Total recebido'}: ${cash(total, asset.currency)}`}</Body> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: t.warn, fontSize: 14 }}>{error}</Text> : null}
        <Button title="Guardar operação" onPress={save} />
          </>
        ) : index ? <Body mute>Escolhe o ativo para continuares.</Body> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
