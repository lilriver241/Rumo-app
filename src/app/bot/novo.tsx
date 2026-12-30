import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput } from 'react-native';
import { AssetChecklist } from '@/components/asset-checklist';
import { Body, Button, Card, Chips, Disclosure, Fields, H3, NumberField, RadioList } from '@/components/ui';
import { Bot, STRATEGIES, Strategy, strategyOf, yearsBefore } from '@/lib/bot';
import { todayIso } from '@/lib/input';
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
  const adv = state.advanced;
  const params = useLocalSearchParams<{ strategy?: string; symbols?: string }>();
  const [strategy, setStrategy] = useState<Strategy>(STRATEGIES.find((s) => s.id === params.strategy)?.id ?? 'mensal');
  const [symbols, setSymbols] = useState<string[]>(params.symbols ? params.symbols.split(',').slice(0, MAX) : ['VWCE.DE']);
  const [capital, setCapital] = useState(5000);
  const [years, setYears] = useState<(typeof STARTS)[number]['value']>(adv ? '1' : '0');
  const [maxLoss, setMaxLoss] = useState(adv ? 20 : 0);
  const [stop, setStop] = useState(0);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const create = () => {
    if (!symbols.length) return setError('Escolhe pelo menos um ativo.');
    if (capital < 50) return setError('Põe pelo menos 50 €.');
    const today = todayIso();
    const bot: Bot = {
      id: `${Date.now()}`,
      name: name.trim() || `${strategyOf(strategy).label}`,
      strategy,
      symbols,
      capital,
      start: yearsBefore(today, Number(years)),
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
        <H3>Como?</H3>
        <RadioList options={STRATEGIES.filter((s) => adv || s.id === strategy || ['manter', 'mensal', 'cruzamento', 'quantico'].includes(s.id)).map((s) => ({ value: s.id, label: adv || ['manter', 'mensal', 'quantico'].includes(s.id) ? s.label : 'Seguir a tendência', note: adv ? s.about : s.short }))} value={strategy} onChange={setStrategy} />
      </Card>

      <Card>
        <H3>Em quê?</H3>
        <AssetChecklist value={symbols} onChange={(v) => { setError(''); setSymbols(v); }} max={MAX} />
      </Card>

      <Card>
        <H3>Com quanto?</H3>
        <Fields>
          <NumberField label="Dinheiro de treino" suffix="€" value={capital} onChange={(v) => setCapital(Math.max(0, v))} />
        </Fields>
      </Card>

      {adv ? (
        <>
      <Card>
        <H3>A partir de quando?</H3>
        <Chips options={STARTS} value={years} onChange={setYears} />
        <Body mute>{years === '0' ? 'Começa na próxima sessão da bolsa. É o teste mais honesto, mas precisa de tempo.' : 'Mostra já como se teria portado e continua sozinho a partir de hoje. O passado não garante o futuro.'}</Body>
      </Card>

      <Disclosure title="Limites de perda e nome">
        <Fields>
          <NumberField label="Parar se perder" suffix="%" value={maxLoss} onChange={(v) => setMaxLoss(Math.min(99, Math.max(0, v)))} hint="Vende tudo e para. 0 desliga." />
          <NumberField label="Vender um ativo se cair" suffix="%" value={stop} onChange={(v) => setStop(Math.min(99, Math.max(0, v)))} hint="Desde a compra. 0 desliga." />
        </Fields>
        <TextInput value={name} onChangeText={setName} maxLength={40} placeholder={`Nome: ${strategyOf(strategy).label}`} placeholderTextColor={t.mute} accessibilityLabel="Nome do bot" style={[{ backgroundColor: t.surface, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: t.ink }, noOutline]} />
      </Disclosure>
        </>
      ) : null}

      {error ? <Text accessibilityRole="alert" style={{ color: t.warn, fontSize: 15 }}>{error}</Text> : null}
      <Button title="Criar bot" onPress={create} />
    </ScrollView>
  );
}
