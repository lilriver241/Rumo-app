import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { ScrollView, Text, TextInput } from 'react-native';
import { Body, Button, Card, Disclosure, H3, Row } from '@/components/ui';
import { backupName, makeBackup, ParsedBackup, parseBackup } from '@/lib/backup';
import { copyText, saveFile } from '@/state/backup-file';
import { INITIAL_STATE, useStore } from '@/state/store';
import { noOutline, useTheme } from '@/theme';

const when = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Copia() {
  const t = useTheme();
  const { state, update } = useStore();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');
  const [found, setFound] = useState<Extract<ParsedBackup, { ok: true }> | null>(null);

  const save = async () => {
    setError('');
    setMsg('');
    const now = new Date();
    try {
      if ((await saveFile(backupName(now), makeBackup(state, now))) === 'cancelado') return;
      update({ lastBackup: now.toISOString() });
      setMsg('Cópia entregue. Confirma que o ficheiro ficou num sítio teu, como os Ficheiros ou o email.');
    } catch {
      setError('Não consegui criar o ficheiro. Tenta outra vez.');
    }
  };

  const copy = async () => {
    setError('');
    setMsg('');
    const now = new Date();
    if (!(await copyText(makeBackup(state, now)))) return setError('O telemóvel não deixou copiar. Tenta outra vez.');
    update({ lastBackup: now.toISOString() });
    setMsg('Copiado. Cola agora numa nota ou num email para ti.');
  };

  const readPasted = () => {
    setError('');
    setMsg('');
    const parsed = parseBackup(pasted.trim(), INITIAL_STATE);
    if (!parsed.ok) return setError(parsed.error);
    setFound(parsed);
    setPasted('');
  };

  const pick = async () => {
    setError('');
    setMsg('');
    setFound(null);
    const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    const a = res.canceled ? undefined : res.assets?.[0];
    if (!a) return;
    try {
      const parsed = parseBackup(a.file ? await a.file.text() : await (await fetch(a.uri)).text(), INITIAL_STATE);
      if (parsed.ok) setFound(parsed);
      else setError(parsed.error);
    } catch {
      setError('Não consegui ler o ficheiro.');
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <Card>
        <H3>Guardar</H3>
        <Body>Guarda um ficheiro com tudo o que tens na app. Se trocares de telemóvel, é ele que traz tudo de volta.</Body>
        <Row left="Última cópia" right={state.lastBackup ? when(state.lastBackup) : 'nenhuma'} />
        <Button title="Guardar num ficheiro" onPress={save} />
        <Body mute>Não tem palavra-passe, por isso guarda-o num sítio só teu. As chaves não vão incluídas.</Body>
        <Disclosure title="O ficheiro não funciona?">
          <Body mute>Copia tudo como texto e cola numa nota.</Body>
          <Button ghost title="Copiar como texto" onPress={copy} />
        </Disclosure>
        {msg ? <Text accessibilityRole="alert" style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{msg}</Text> : null}
      </Card>

      <Card>
        <H3>Trazer de volta</H3>
        <Body>Escolhe um ficheiro guardado antes. Vês o que tem dentro antes de mudares alguma coisa.</Body>
        {found ? (
          <>
            <Row left="Cópia de" right={when(found.createdAt)} />
            <Row left="Operações reais" right={`${found.state.operations.filter((o) => o.mode === 'real').length}`} />
            <Row left="Bots" right={`${found.state.bots.length}`} />
            <Row left="Operações de treino" right={`${found.state.operations.filter((o) => o.mode === 'simulada').length}`} />
            <Text style={{ color: t.warn, fontSize: 14 }}>{`Vai substituir tudo o que tens agora neste dispositivo, incluindo ${state.operations.length} ${state.operations.length === 1 ? 'operação' : 'operações'}.`}</Text>
            <Button
              title="Substituir pelos dados da cópia"
              onPress={() => {
                update(found.state);
                setFound(null);
                setMsg('Dados repostos.');
              }}
            />
            <Button ghost title="Cancelar" onPress={() => setFound(null)} />
          </>
        ) : (
          <>
            <Button ghost title="Escolher ficheiro" onPress={pick} />
            <Disclosure title="Colar o texto da cópia">
              <TextInput value={pasted} onChangeText={setPasted} multiline placeholder="Cola aqui" placeholderTextColor={t.mute} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Texto da cópia" style={[{ backgroundColor: t.surface, borderRadius: 12, minHeight: 90, maxHeight: 160, padding: 14, fontSize: 14, color: t.ink }, noOutline]} />
              <Button ghost title="Ler texto" onPress={readPasted} />
            </Disclosure>
          </>
        )}
      </Card>
      {error ? <Text accessibilityRole="alert" style={{ color: t.warn, fontSize: 15 }}>{error}</Text> : null}
    </ScrollView>
  );
}
