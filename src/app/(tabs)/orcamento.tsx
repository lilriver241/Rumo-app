import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bar, Big, Body, Button, Card, Disclosure, Fab, Fields, H3, Label, NumberField, Row, Screen } from '@/components/ui';
import { categoryOf, parseStatementCsv, summarize } from '@/lib/budget';
import { eur } from '@/lib/format';
import { useCategories, useStore } from '@/state/store';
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
  const cats = useCategories();
  const b = summarize(state.income, state.transactions, cats);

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

  const sorted = state.transactions.map((tx, idx) => ({ tx, idx })).sort((a, z) => (a.tx.date < z.tx.date ? 1 : -1));
  const remove = (idx: number) => update({ transactions: state.transactions.filter((_, i) => i !== idx) });
  const hasTx = state.transactions.length > 0;

  return (
    <Screen
      kicker="Orçamento do mês"
      title={hasTx ? `Gastaste ${eur(b.spent)} de ${eur(state.income)}` : 'Começa por registar o que gastas'}
      overlay={<Fab label="Registar" onPress={() => router.push('/nova-despesa')} />}
    >
      {!hasTx ? (
        <Card>
          <Body>Toca em <Text style={{ fontWeight: '700' }}>Registar</Text> sempre que gastares, ou importa de uma vez o extrato do teu banco.</Body>
          <Button ghost title="Importar extrato do banco (CSV)" onPress={importCsv} />
        </Card>
      ) : null}
      <Card>
        <Label>Ainda podes gastar este mês</Label>
        <Big size={40}>{eur(Math.max(0, b.planned - b.spent))}</Big>
        <Bar value={(b.spent / Math.max(1, b.planned)) * 100} over={b.spent > b.planned} />
        <Row left="Orçamento para gastos" right={eur(b.planned)} />
        <Row left="Já gasto" right={eur(b.spent, 2)} />
        <Row left="Rendimento líquido" right={eur(state.income)} />
        <Disclosure title="Alterar orçamento, rendimento ou importar extrato">
          <Fields>
            {cats.map((c) => (
              <NumberField
                key={c.name}
                label={c.name}
                suffix="€"
                value={c.budget}
                onChange={(v) => update({ categoryBudgets: { ...state.categoryBudgets, [c.name]: v } })}
              />
            ))}
          </Fields>
          <Fields>
            <NumberField label="Rendimento líquido mensal" suffix="€" value={state.income} onChange={(v) => update({ income: v })} />
          </Fields>
          <Button ghost title="Importar extrato do banco (CSV)" onPress={importCsv} />
          <Body mute>{msg}</Body>
        </Disclosure>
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
        {!hasTx ? <Body mute>Ainda não há movimentos.</Body> : null}
        {sorted.map(({ tx, idx }) => (
          <View key={`${tx.date}-${idx}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.rule }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink }}>{tx.description}</Text>
              <Body mute>
                {new Date(`${tx.date}T12:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} · {tx.amount < 0 ? categoryOf(tx, cats) : 'Receita'}
              </Body>
            </View>
            <Text style={{ color: tx.amount < 0 ? t.ink : t.brand, fontVariant: ['tabular-nums'], fontWeight: '600' }}>{eur(tx.amount, 2)}</Text>
            <Pressable onPress={() => remove(idx)} accessibilityRole="button" accessibilityLabel={`Apagar ${tx.description}`} hitSlop={8} style={{ width: 32, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.mute, fontSize: 18 }}>×</Text>
            </Pressable>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
