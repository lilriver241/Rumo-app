import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { Body, Button, Card, H3 } from '@/components/ui';
import { AI_MODEL } from '@/lib/ai';
import { useApiKey } from '@/state/secrets';
import { noOutline, useTheme } from '@/theme';

export default function IaDefinicoes() {
  const t = useTheme();
  const { key, loaded, save } = useApiKey();
  const [value, setValue] = useState('');
  useEffect(() => {
    if (loaded) setValue(key ?? '');
  }, [loaded, key]);
  const masked = key ? `${key.slice(0, 10)}…${key.slice(-4)}` : null;

  return (
    <>
      <Stack.Screen options={{ title: 'Assistente de IA' }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Card>
          <H3>Como funciona</H3>
          <Body>A IA (Claude, da Anthropic) lê os números do gráfico, procura notícias recentes e explica o ativo tendo em conta a tua carteira.</Body>
          <Body>Sem chave: em cada ativo tens "Copiar para o Claude", para colares a pergunta no Claude normal.</Body>
          <Body mute>{`Com chave: a resposta aparece dentro do Rumo. Criar a chave é grátis, mas cada análise gasta créditos comprados à Anthropic. Os planos Max e Team do Claude incluem créditos mensais para isto. Modelo: ${AI_MODEL}.`}</Body>
        </Card>
        <Card>
          <H3>A tua chave</H3>
          <Body mute>Cria uma em platform.claude.com, em "API Keys", e cola-a aqui. Fica guardada só neste telemóvel.</Body>
          <Pressable onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')} accessibilityRole="link" style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ color: t.brand, fontWeight: '600' }}>Abrir a página das chaves ›</Text>
          </Pressable>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder="sk-ant-…"
            placeholderTextColor={t.mute}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            accessibilityLabel="Chave da API da Anthropic"
            style={[{ borderWidth: 1, borderColor: t.rule, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, fontSize: 15, color: t.ink }, noOutline]}
          />
          {masked ? <Body mute>{`Guardada: ${masked}`}</Body> : null}
          <Button
            title="Guardar"
            onPress={async () => {
              await save(value);
              router.back();
            }}
          />
          {key ? <Button ghost title="Apagar chave" onPress={() => save('').then(() => setValue(''))} /> : null}
        </Card>
      </ScrollView>
    </>
  );
}
