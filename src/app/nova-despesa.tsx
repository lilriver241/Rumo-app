import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Segmented } from '@/components/ui';
import { categorize, DEFAULT_CATEGORIES, todayIso } from '@/lib/budget';
import { eur } from '@/lib/format';
import { parseNumberInput } from '@/lib/profile';
import { useStore } from '@/state/store';
import { noOutline, serif, useTheme } from '@/theme';

type Kind = 'out' | 'in';

/** Registo rápido: valor, categoria e (opcional) descrição. */
export default function NewTransaction() {
  const t = useTheme();
  const { state, update } = useStore();
  const [kind, setKind] = useState<Kind>('out');
  const [amountText, setAmountText] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const amount = parseNumberInput(amountText);
  const suggested = desc ? categorize(desc) : null;
  const category = kind === 'in' ? 'Receita' : (cat ?? (suggested && suggested !== 'Outros' ? suggested : null) ?? 'Outros');

  const save = () => {
    if (amount <= 0) return;
    const tx = {
      date: todayIso(),
      description: desc.trim() || (kind === 'in' ? 'Receita' : category),
      amount: kind === 'out' ? -amount : amount,
      ...(kind === 'out' ? { category } : {}),
    };
    update({ transactions: [tx, ...state.transactions] });
    router.back();
  };

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Segmented<Kind> value={kind} onChange={setKind} options={[{ value: 'out', label: 'Despesa' }, { value: 'in', label: 'Receita' }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: t.brand, paddingBottom: 4 }}>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            placeholder="0"
            placeholderTextColor={t.rule}
            keyboardType="decimal-pad"
            inputMode="decimal"
            autoFocus
            accessibilityLabel="Valor"
            style={[{ flex: 1, minWidth: 0, fontFamily: serif, fontSize: 48, color: t.ink, paddingVertical: 4 }, noOutline]}
          />
          <Text style={{ fontFamily: serif, fontSize: 36, color: t.mute }}>€</Text>
        </View>
        <TextInput
          value={desc}
          onChangeText={setDesc}
          placeholder={kind === 'out' ? 'Onde? (ex.: Continente, Glovo)' : 'De onde? (ex.: salário)'}
          placeholderTextColor={t.mute}
          accessibilityLabel="Descrição"
          returnKeyType="done"
          onSubmitEditing={save}
          style={[{ borderWidth: 1, borderColor: t.rule, borderRadius: 10, paddingHorizontal: 12, minHeight: 48, fontSize: 16, color: t.ink }, noOutline]}
        />
        {kind === 'out' ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: t.ink, fontWeight: '500' }}>Categoria</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DEFAULT_CATEGORIES.map((c) => {
                const on = c.name === category;
                return (
                  <Pressable
                    key={c.name}
                    onPress={() => setCat(c.name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', borderWidth: 1, borderColor: on ? t.brand : t.rule, backgroundColor: on ? t.brand : t.bg }}
                  >
                    <Text style={{ color: on ? t.bg : t.ink, fontWeight: on ? '600' : '400' }}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
        <Button title={amount > 0 ? `Guardar ${eur(amount, amount % 1 ? 2 : 0)}` : 'Escreve o valor'} onPress={save} />
      </ScrollView>
    </SafeAreaView>
  );
}
