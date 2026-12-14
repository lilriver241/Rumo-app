import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Bar, Big, Body, Button, Card, Fields, H3, Label, NumberField, Row, Screen } from '@/components/ui';
import { categorize, parseStatementCsv, SAMPLE_TRANSACTIONS, summarize } from '@/lib/budget';
import { eur, pct } from '@/lib/format';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

async function readPicked(asset: DocumentPicker.DocumentPickerAsset): Promise<string> {
  if (asset.file) return asset.file.text(); // web
  const res = await fetch(asset.uri); // iOS / Android
  return res.text();
}

export default function Budget() {
  const t = useTheme();
  const { state, update } = useStore();
  const [msg, setMsg] = useState('Formato do CSV: data;descrição;valor. Valores negativos são despesas.');
  const b = summarize(state.income, state.transactions);

  const importCsv = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const txs = parseStatementCsv(await readPicked(asset));
    if (txs.length) {
      update({ transactions: txs });
      setMsg(`Importados ${txs.length} movimentos de ${asset.name}.`);
    } else setMsg('Não encontrei linhas no formato data;descrição;valor.');
  };

  const sorted = [...state.transactions].sort((a, z) => (a.date < z.date ? 1 : -1));

  return (
    <Screen kicker="Dados de exemplo" title="Orçamento do mês">
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button title="Importar extrato CSV" onPress={importCsv} />
        <Button ghost title="Repor exemplo" onPress={() => { update({ transactions: SAMPLE_TRANSACTIONS }); setMsg('Exemplo reposto.'); }} />
      </View>
      <Card>
        <Label>Rendimento líquido</Label>
        <Big size={40}>{eur(state.income)}</Big>
        <Row left="Gasto até agora" right={`${eur(b.spent, 2)} de ${eur(b.planned)}`} />
        <Row left="Poupança do mês" right={eur(b.saved, 2)} />
        <Row left="Taxa de poupança" right={pct(b.savingsRatePct)} />
        <Fields>
          <NumberField label="Rendimento líquido mensal" suffix="€" value={state.income} onChange={(v) => update({ income: v })} />
        </Fields>
        <Body mute>{msg}</Body>
      </Card>
      <Card>
        <H3>Por categoria, gasto face ao orçamento</H3>
        {b.byCategory.map((c) => (
          <View key={c.name} style={{ gap: 6, paddingVertical: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.ink }}>{c.name}</Text>
              <Text style={{ color: c.spent > c.budget ? t.warn : t.ink, fontVariant: ['tabular-nums'] }}>
                {eur(c.spent)} / {eur(c.budget)}
              </Text>
            </View>
            <Bar value={(c.spent / c.budget) * 100} over={c.spent > c.budget} />
          </View>
        ))}
      </Card>
      <Card>
        <H3>Movimentos</H3>
        {sorted.map((tx, i) => (
          <View key={`${tx.date}-${i}`} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.rule }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink }}>{tx.description}</Text>
              <Body mute>
                {new Date(`${tx.date}T12:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} · {categorize(tx.description)}
              </Body>
            </View>
            <Text style={{ color: tx.amount < 0 ? t.ink : t.brand, fontVariant: ['tabular-nums'], fontWeight: '600' }}>{eur(tx.amount, 2)}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
