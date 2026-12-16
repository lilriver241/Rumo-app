import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SearchField } from '@/components/asset-picker';
import { Badge } from '@/components/asset-row';
import { Body, Button, Card, Chips, Fields, H3, NumberField } from '@/components/ui';
import { Bot, STRATEGIES, Strategy, strategyOf } from '@/lib/bot';
import { todayIso } from '@/lib/input';
import { searchAssets } from '@/lib/market';
import { useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

const STARTS = [
  { value: '0', label: 'Hoje' },
  { value: '1', label: 'Há 1 ano' },
  { value: '3', label: 'Há 3 anos' },
] as const;
const MAX = 10;

export default function NovoBot() {
  const t = useTheme();
  const { state, update } = useStore();
  const { data: index } = useMarketIndex();
  const [strategy, setStrategy] = useState<Strategy>('mensal');
  const [symbols, setSymbols] = useState<string[]>(['VWCE.DE']);
  const [q, setQ] = useState('');
  const [capital, setCapital] = useState(5000);
  const [years, setYears] = useState<(typeof STARTS)[number]['value']>('1');
  const [maxLoss, setMaxLoss] = useState(20);
  const [stop, setStop] = useState(0);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const tradable = (index?.assets ?? []).filter((a) => a.kind !== 'Índice');
  const list = q.trim() ? searchAssets(tradable, q).slice(0, 6) : tradable.filter((a) => state.favorites.includes(a.symbol) || symbols.includes(a.symbol));
  const toggle = (s: string) => {
    setError('');
    if (symbols.includes(s)) return setSymbols(symbols.filter((x) => x !== s));
    if (symbols.length >= MAX) return setError(`No máximo ${MAX} ativos por bot.`);
    setSymbols([...symbols, s]);
  };

  const create = () => {
    if (!symbols.length) return setError('Escolhe pelo menos um ativo.');
    if (capital < 50) return setError('Põe pelo menos 50 € fictícios.');
    const today = todayIso();
    const bot: Bot = {
      id: `${Date.now()}`,
      name: name.trim() || `${strategyOf(strategy).label}`,
      strategy,
      symbols,
      capital,
      start: `${Number(today.slice(0, 4)) - Number(years)}${today.slice(4).replace('-02-29', '-02-28')}`,
      created: today,
      maxLossPct: maxLoss,
      stopPct: stop,
      costs: state.orderCosts,
      endedOn: null,
    };
    update({ bots: [...state.bots, bot] });
    router.replace({ pathname: '/bot/[id]', params: { id: bot.id } });
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 28, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <Card>
        <H3>Estratégia</H3>
        <Chips options={STRATEGIES.map((s) => ({ value: s.id, label: s.label }))} value={strategy} onChange={setStrategy} />
        <Body>{strategyOf(strategy).about}</Body>
      </Card>

      <Card>
        <H3>{`Ativos (${symbols.length})`}</H3>
        <Body mute>O dinheiro é dividido em partes iguais.</Body>
        <SearchField value={q} onChange={setQ} />
        <View>
          {list.map((a) => {
            const on = symbols.includes(a.symbol);
            return (
              <Pressable key={a.symbol} onPress={() => toggle(a.symbol)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 }}>
                <Badge symbol={a.symbol} size={36} />
                <Text style={{ flex: 1, color: t.ink, fontSize: 16, fontWeight: '600' }}>{a.name}</Text>
                <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? t.ink : t.mute, backgroundColor: on ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Text style={{ color: t.bg, fontSize: 14, fontWeight: '700' }}>✓</Text> : null}
                </View>
              </Pressable>
            );
          })}
          {q.trim() && !list.length ? <Body mute>Nenhum ativo com esse nome.</Body> : null}
        </View>
      </Card>

      <Card>
        <H3>Dinheiro e limites</H3>
        <Fields>
          <NumberField label="Dinheiro fictício" suffix="€" value={capital} onChange={(v) => setCapital(Math.max(0, v))} />
          <NumberField label="Para se perder" suffix="%" value={maxLoss} onChange={(v) => setMaxLoss(Math.min(99, Math.max(0, v)))} hint="Vende tudo e para. 0 desliga." />
          <NumberField label="Vende um ativo se cair" suffix="%" value={stop} onChange={(v) => setStop(Math.min(99, Math.max(0, v)))} hint="Desde a compra. 0 desliga." />
        </Fields>
      </Card>

      <Card>
        <H3>Começar quando?</H3>
        <Chips options={STARTS} value={years} onChange={setYears} />
        <Body mute>{years === '0' ? 'Começa na próxima abertura. É o teste mais honesto, mas precisa de tempo.' : 'Vês já como se teria portado. Daqui para a frente, o bot continua sozinho e a app separa as duas partes.'}</Body>
      </Card>

      <Card>
        <H3>Nome</H3>
        <TextInput value={name} onChangeText={setName} maxLength={40} placeholder={strategyOf(strategy).label} placeholderTextColor={t.mute} accessibilityLabel="Nome do bot" style={[{ backgroundColor: t.surface, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: t.ink }, noOutline]} />
      </Card>

      {error ? <Text accessibilityRole="alert" style={{ color: t.warn, fontSize: 15 }}>{error}</Text> : null}
      <Button title="Criar bot" onPress={create} />
    </ScrollView>
  );
}
