import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Chips, Disclosure, Fields, H3, LinkRow, NumberField, Toggle } from '@/components/ui';
import { BROKERS, brokerOf, OrderCosts } from '@/lib/order';
import { useApiKey, useLiveKey } from '@/state/secrets';
import { deleteOldData, hasOldData, useStore } from '@/state/store';

/** Diz quantas operações ainda não estão em nenhuma cópia (o identificador começa pela hora do registo). */
function backupNote(last: string | null, ops: { id: string }[]): string {
  if (!last) return 'Ainda não tens nenhuma.';
  const n = ops.filter((o) => Number(o.id.split('-')[0]) > Date.parse(last)).length;
  const when = new Date(last).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });
  return n ? `Última cópia a ${when}. ${n === 1 ? 'Há 1 operação nova' : `Há ${n} operações novas`} desde então.` : `Última cópia a ${when}.`;
}

export default function Definicoes() {
  const { state, update } = useStore();
  const { key } = useApiKey();
  const { key: liveKey } = useLiveKey();
  const [ask, setAsk] = useState<'conta' | 'antigos' | null>(null);
  const [old, setOld] = useState(false);
  useEffect(() => {
    hasOldData().then(setOld, () => {});
  }, []);
  const sims = state.operations.filter((o) => o.mode === 'simulada').length;
  const setCost = (p: Partial<OrderCosts>) => update({ orderCosts: { ...state.orderCosts, ...p } });

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 28, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <Card>
        <H3>Que corretora usas?</H3>
        <Body mute>Para o treino ter os custos dela.</Body>
        <Chips options={BROKERS.map((b) => ({ value: b.id, label: b.label }))} value={brokerOf(state.orderCosts)} onChange={(id) => update({ orderCosts: BROKERS.find((b) => b.id === id)!.costs })} />
        {state.advanced ? <Body mute>Valores de dezembro de 2026. Confirma no preçário.</Body> : null}
        {state.advanced ? <Disclosure title="Outra corretora, ou mudar os custos">
        <Fields>
          <NumberField label="Comissão fixa" suffix="€" value={state.orderCosts.commission} onChange={(v) => setCost({ commission: Math.max(0, v) })} />
          <NumberField label="Comissão sobre o valor" suffix="%" value={state.orderCosts.commissionPct} onChange={(v) => setCost({ commissionPct: Math.min(10, Math.max(0, v)) })} />
          <NumberField label="Câmbio" suffix="%" value={state.orderCosts.fxPct} onChange={(v) => setCost({ fxPct: Math.min(10, Math.max(0, v)) })} />
          <NumberField label="Diferença de preço" suffix="%" value={state.orderCosts.spreadPct} onChange={(v) => setCost({ spreadPct: Math.min(10, Math.max(0, v)) })} />
        </Fields>
        </Disclosure> : null}
      </Card>

      <Card>
        <H3>Conta de treino</H3>
        <Fields>
          <NumberField label="Dinheiro inicial" suffix="€" value={state.simCash} onChange={(v) => update({ simCash: Math.max(0, v) })} />
        </Fields>
        {sims ? (
          <Button
            ghost
            title={ask === 'conta' ? `Confirmar: apagar ${sims} ${sims === 1 ? 'operação de treino' : 'operações de treino'}` : 'Recomeçar do zero'}
            onPress={() => {
              if (ask !== 'conta') return setAsk('conta');
              setAsk(null);
              update({ operations: state.operations.filter((o) => o.mode !== 'simulada') });
            }}
          />
        ) : null}
      </Card>

      <View>
        <LinkRow title="Cópia de segurança" note={backupNote(state.lastBackup, state.operations)} onPress={() => router.push('/copia')} />
        {state.advanced ? <LinkRow title="Preços ao vivo" note="A cripto já está. As ações dos EUA precisam de uma chave gratuita." value={liveKey ? 'Ligado' : undefined} onPress={() => router.push('/ao-vivo')} /> : null}
        {state.advanced ? <LinkRow title="Respostas da IA na app" note="Opcional, com uma chave paga" value={key ? 'Ligado' : undefined} onPress={() => router.push('/ia')} /> : null}
        <LinkRow title="Aprender o básico" onPress={() => router.push('/aprender')} />
      </View>

      <View style={{ gap: 6 }}>
        <Toggle label="Modo avançado" value={state.advanced} onChange={(advanced) => update({ advanced })} />
        <Body mute>Velas, TradingView, sinais e custos ao pormenor.</Body>
      </View>

      {old ? (
        <Card>
          <H3>Dados antigos</H3>
          <Body>O orçamento, as metas e a simulação da casa já não aparecem, mas continuam guardados neste dispositivo.</Body>
          <Button
            ghost
            title={ask === 'antigos' ? 'Confirmar: apagar de vez' : 'Apagar dados antigos'}
            onPress={() => {
              if (ask !== 'antigos') return setAsk('antigos');
              setAsk(null);
              deleteOldData().then(() => setOld(false), () => {});
            }}
          />
        </Card>
      ) : null}

      <Body mute>O Rumo não é uma corretora e não dá conselhos financeiros.</Body>
    </ScrollView>
  );
}
