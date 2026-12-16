import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Body, Button, Card, H3, Row } from '@/components/ui';
import { backupName, makeBackup, ParsedBackup, parseBackup } from '@/lib/backup';
import { saveFile } from '@/state/backup-file';
import { INITIAL_STATE, useStore } from '@/state/store';
import { useTheme } from '@/theme';

const when = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Copia() {
  const t = useTheme();
  const { state, update } = useStore();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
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

  const pick = async () => {
    setError('');
    setMsg('');
    setFound(null);
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true });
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
        <Body>Cria um ficheiro com a carteira, os sinais, os gastos, as metas e a simulação da casa.</Body>
        <Body mute>O ficheiro tem os teus números e não está protegido por palavra-passe. Guarda-o num sítio só teu. A chave da IA não vai incluída.</Body>
        <Row left="Última cópia" right={state.lastBackup ? when(state.lastBackup) : 'nenhuma'} />
        <Button title="Guardar cópia" onPress={save} />
      </Card>

      <Card>
        <H3>Repor</H3>
        <Body>Escolhe um ficheiro guardado antes. Vês o que tem dentro antes de mudares alguma coisa.</Body>
        {found ? (
          <>
            <Row left="Cópia de" right={when(found.createdAt)} />
            <Row left="Operações reais" right={`${found.state.operations.filter((o) => o.mode === 'real').length}`} />
            <Row left="Operações simuladas" right={`${found.state.operations.filter((o) => o.mode === 'simulada').length}`} />
            <Row left="Movimentos do orçamento" right={`${found.state.transactions.length}`} />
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
          <Button ghost title="Escolher ficheiro" onPress={pick} />
        )}
      </Card>
      {msg ? <Text accessibilityRole="alert" style={{ color: t.brand, fontSize: 15, fontWeight: '600' }}>{msg}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: t.warn, fontSize: 15 }}>{error}</Text> : null}
    </ScrollView>
  );
}
