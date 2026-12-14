import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, NumberField, Toggle } from '@/components/ui';
import { OnboardingAnswers, profileFromAnswers } from '@/lib/profile';
import { useStore } from '@/state/store';
import { noOutline, serif, useTheme } from '@/theme';

/** Boas-vindas: uma pergunta de cada vez, e no fim a app fica com os teus números. */
export default function Welcome() {
  const t = useTheme();
  const { start, showSample } = useStore();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<OnboardingAnswers>({ name: '', income: 0, saved: 0, monthlySaving: 0, housePrice: 0, young: true, otherDebtMonthly: 0 });
  const set = (p: Partial<OnboardingAnswers>) => setA((x) => ({ ...x, ...p }));

  const steps = [
    {
      title: 'Olá! Vamos pôr o Rumo com os teus números.',
      body: 'São 4 perguntas rápidas. Os dados ficam só neste telemóvel.',
      field: (
        <View>
          <Text style={{ color: t.ink, fontSize: 14, fontWeight: '500', marginBottom: 6 }}>Como te chamas?</Text>
          <TextInput
            value={a.name}
            onChangeText={(v) => set({ name: v })}
            placeholder="O teu nome"
            placeholderTextColor={t.mute}
            autoFocus
            accessibilityLabel="Nome"
            style={[{ borderWidth: 1, borderColor: t.rule, borderRadius: 10, paddingHorizontal: 12, minHeight: 48, fontSize: 18, color: t.ink }, noOutline]}
          />
        </View>
      ),
    },
    {
      title: 'Quanto recebes por mês?',
      body: 'O valor líquido, que entra na conta. Se juntas rendimentos com alguém, põe o total do agregado.',
      field: <NumberField label="Rendimento líquido mensal" suffix="€" value={a.income} onChange={(v) => set({ income: v })} />,
    },
    {
      title: 'E de poupança?',
      body: 'O que já tens guardado, e quanto achas que consegues pôr de parte por mês.',
      field: (
        <View style={{ gap: 12 }}>
          <NumberField label="Já tenho poupado" suffix="€" value={a.saved} onChange={(v) => set({ saved: v })} />
          <NumberField label="Consigo poupar por mês" suffix="€" value={a.monthlySaving} onChange={(v) => set({ monthlySaving: v })} />
          <NumberField label="Prestações que já pagas (carro, cartão…)" suffix="€/mês" value={a.otherDebtMonthly} onChange={(v) => set({ otherDebtMonthly: v })} />
        </View>
      ),
    },
    {
      title: 'Que casa tens em mente?',
      body: 'Um valor aproximado chega. Se ainda não sabes, deixa em branco e ajustas depois.',
      field: (
        <View style={{ gap: 12 }}>
          <NumberField label="Preço da casa" suffix="€" value={a.housePrice} onChange={(v) => set({ housePrice: v })} />
          <Toggle label="Tenho até 35 anos e é a minha primeira casa (isenção de IMT)" value={a.young} onChange={(v) => set({ young: v })} />
        </View>
      ),
    },
  ];
  const last = step === steps.length - 1;
  const cur = steps[step];

  const finish = () => {
    start(profileFromAnswers(a));
    router.replace('/');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 20, maxWidth: 560, width: '100%', alignSelf: 'center', flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Passo ${step + 1} de ${steps.length}`}>
            {steps.map((_, i) => (
              <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? t.brand : t.rule }} />
            ))}
          </View>
          <Text style={{ fontFamily: serif, fontSize: 32, lineHeight: 36, color: t.ink }}>{cur.title}</Text>
          <Text style={{ color: t.mute, fontSize: 16, lineHeight: 23 }}>{cur.body}</Text>
          {cur.field}
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {step > 0 ? (
              <View style={{ flex: 1 }}>
                <Button ghost title="Voltar" onPress={() => setStep(step - 1)} />
              </View>
            ) : null}
            <View style={{ flex: 2 }}>
              <Button title={last ? 'Começar' : 'Continuar'} onPress={() => (last ? finish() : setStep(step + 1))} />
            </View>
          </View>
          {step === 0 ? (
            <Pressable
              onPress={() => {
                showSample();
                router.replace('/');
              }}
              accessibilityRole="button"
              style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: t.brand, fontWeight: '600' }}>Só quero espreitar com dados de exemplo</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
