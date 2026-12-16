import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { RichText } from '@/components/rich';
import { Body, Button, Card, H3, LinkRow } from '@/components/ui';
import { aiErrorMessage, askClaude, ChatMessage, promptToPaste } from '@/lib/ai';
import { copyText } from '@/state/backup-file';
import { useApiKey } from '@/state/secrets';
import { useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

type Turn = { role: 'user' | 'assistant'; text: string };

/**
 * Conversa com a IA. `firstMessage` junta à primeira pergunta o contexto (dados do ativo, artigo, metas).
 */
export function AiChat({
  title = 'Pergunta à IA',
  startLabel,
  startQuestion,
  quick,
  firstMessage,
  placeholder,
}: {
  title?: string;
  startLabel?: string;
  startQuestion?: string;
  quick: string[];
  firstMessage: (question: string) => string;
  placeholder: string;
}) {
  const t = useTheme();
  const { key } = useApiKey();
  const { state } = useStore();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [convo, setConvo] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const questions = startQuestion ? [startQuestion, ...quick] : quick;
  const [copied, setCopied] = useState<{ q: string; ok: boolean } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const send = async (question: string) => {
    if (!key || busy) return;
    const content = convo.length === 0 ? firstMessage(question) : question;
    const next: ChatMessage[] = [...convo, { role: 'user', content }];
    setTurns((x) => [...x, { role: 'user', text: question }, { role: 'assistant', text: '' }]);
    setBusy(true);
    setDraft('');
    abort.current = new AbortController();
    const setLast = (text: string) => setTurns((x) => [...x.slice(0, -1), { role: 'assistant', text }]);
    try {
      const res = await askClaude({ apiKey: key, messages: next, onText: setLast, signal: abort.current.signal });
      setLast(res.text);
      setConvo(res.messages);
    } catch (e) {
      setLast(aiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <H3>{title}</H3>
      {!key ? (
        <>
          <View>
            {questions.map((q) => (
              <View key={q}>
                <LinkRow title={q} onPress={async () => setCopied({ q, ok: await copyText(promptToPaste(firstMessage(q))) })} />
                {copied?.q !== q ? null : copied.ok ? (
                  <View accessibilityRole="alert" style={{ backgroundColor: t.surface, borderRadius: 16, padding: 16, gap: 10, marginBottom: 12 }}>
                    <Text style={{ color: t.ink, fontSize: 16, fontWeight: '700' }}>Pergunta copiada</Text>
                    <Body>No Claude, cola e envia.</Body>
                    <Button title="Abrir o Claude" onPress={() => Linking.openURL('https://claude.ai/new')} />
                  </View>
                ) : (
                  <Body>O telemóvel não deixou copiar. Toca outra vez na pergunta.</Body>
                )}
              </View>
            ))}
          </View>
          <Body mute>Leva os teus investimentos no texto.</Body>
          {state.advanced ? <LinkRow title="Receber a resposta aqui, sem copiar" note="Precisa de uma chave paga da Anthropic" onPress={() => router.push('/ia')} /> : null}
        </>
      ) : (
        <>
          {turns.length === 0 && startLabel && startQuestion ? (
            <Pressable onPress={() => send(startQuestion)} accessibilityRole="button" style={{ backgroundColor: t.brand, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.bg, fontWeight: '700', fontSize: 16 }}>{`✦ ${startLabel}`}</Text>
            </Pressable>
          ) : null}
          {turns.map((m, i) =>
            m.role === 'user' ? (
              <View key={i} style={{ alignSelf: 'flex-end', backgroundColor: t.brand, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '85%' }}>
                <Text style={{ color: t.bg, fontSize: 15 }}>{m.text}</Text>
              </View>
            ) : (
              <View key={i}>{m.text ? <RichText text={m.text} /> : <ActivityIndicator color={t.brand} style={{ alignSelf: 'flex-start' }} />}</View>
            ),
          )}
          {busy ? (
            <Pressable onPress={() => abort.current?.abort()} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}>
              <Text style={{ color: t.mute, fontWeight: '600' }}>Parar</Text>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {quick.map((q) => (
                <Pressable key={q} onPress={() => send(q)} accessibilityRole="button" style={{ borderWidth: 1, borderColor: t.rule, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                  <Text style={{ color: t.ink, fontSize: 13 }}>{q}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={placeholder}
              placeholderTextColor={t.mute}
              multiline
              editable={!busy}
              accessibilityLabel="Pergunta à IA"
              style={[{ flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: t.rule, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: t.ink }, noOutline]}
            />
            <Pressable onPress={() => draft.trim() && send(draft.trim())} disabled={busy || !draft.trim()} accessibilityRole="button" accessibilityLabel="Enviar" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: busy || !draft.trim() ? t.rule : t.brand, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.bg, fontSize: 20, fontWeight: '700' }}>↑</Text>
            </Pressable>
          </View>
          <Text style={{ color: t.mute, fontSize: 12 }}>Resposta educativa gerada por IA. Pode errar e não é uma recomendação de compra ou venda.</Text>
        </>
      )}
    </Card>
  );
}
