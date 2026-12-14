import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AiChat } from '@/components/ai-chat';
import { RichText } from '@/components/rich';
import { Body, Card } from '@/components/ui';
import { ARTICLES } from '@/lib/learn';
import { useUserContext } from '@/state/user-context';
import { useTheme } from '@/theme';

export default function Artigo() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userContext = useUserContext();
  const a = ARTICLES.find((x) => x.id === id);
  const i = a ? ARTICLES.indexOf(a) : -1;
  const next = i >= 0 ? ARTICLES[(i + 1) % ARTICLES.length] : null;

  if (!a) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Body>Este artigo já não existe.</Body>
      </ScrollView>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: a.category }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={{ color: t.mute, fontSize: 13 }}>{`${a.category} · ${a.minutes} min de leitura · atualizado em ${a.updated}`}</Text>
          <Text style={{ color: t.ink, fontSize: 30, lineHeight: 36, fontFamily: 'Georgia' }} accessibilityRole="header">
            {a.title}
          </Text>
          <Text style={{ color: t.mute, fontSize: 17, lineHeight: 24 }}>{a.summary}</Text>
        </View>
        <RichText text={a.body} />
        {a.action ? (
          <Pressable onPress={() => router.navigate(a.action!.href)} accessibilityRole="button" style={{ borderWidth: 1, borderColor: t.brand, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.brand, fontWeight: '600', fontSize: 15 }}>{`${a.action.label} ›`}</Text>
          </Pressable>
        ) : null}
        <AiChat
          title="Dúvidas? Pergunta à IA"
          quick={a.questions}
          placeholder="Pergunta sobre este tema"
          intro="Liga a IA com a tua chave da Anthropic para fazeres perguntas sobre este tema, com as tuas metas em conta."
          firstMessage={(q) => `A pessoa está a ler este artigo da app:\n"${a.title}"\n${a.body}\n\nContexto da pessoa:\n${userContext()}\n\nPergunta: ${q}\n\nResponde à pergunta (não analises um ativo), com os números da pessoa quando ajudar.`}
        />
        {next ? (
          <Card>
            <Text style={{ color: t.mute, fontSize: 13 }}>A seguir</Text>
            <Pressable onPress={() => router.replace({ pathname: '/aprender/[id]', params: { id: next.id } })} accessibilityRole="button">
              <Text style={{ color: t.ink, fontSize: 18, fontFamily: 'Georgia' }}>{next.title}</Text>
              <Text style={{ color: t.brand, fontWeight: '600', marginTop: 6 }}>Ler ›</Text>
            </Pressable>
          </Card>
        ) : null}
        <Text style={{ color: t.mute, fontSize: 12 }}>Informação geral e educativa, não é aconselhamento financeiro. As regras fiscais mudam com o Orçamento do Estado.</Text>
      </ScrollView>
    </>
  );
}
