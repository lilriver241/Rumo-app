import { useState } from 'react';
import { Linking, ScrollView, Text, TextInput } from 'react-native';
import { Body, Button, Card, H3, Row } from '@/components/ui';
import { testLiveKey, useLive } from '@/state/live';
import { useLiveKey } from '@/state/secrets';
import { noOutline, useTheme } from '@/theme';

export default function AoVivo() {
  const t = useTheme();
  const { key, save } = useLiveKey();
  const { crypto, us } = useLive();
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const connect = async () => {
    if (!value.trim() || busy) return;
    setBusy(true);
    setMsg('A confirmar a chave…');
    const r = await testLiveKey(value);
    setBusy(false);
    if (r === 'recusada') return setMsg('A Finnhub não aceitou esta chave. Copia-a outra vez, sem espaços.');
    if (r === 'sem ligação') return setMsg('Não consegui falar com a Finnhub. Tenta daqui a pouco.');
    await save(value);
    setValue('');
    setMsg('Ligado. Os preços mexem quando a bolsa dos EUA está aberta.');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 28, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <Card>
        <H3>Estado</H3>
        <Row left="Cripto (Kraken)" right={crypto} />
        <Row left="Ações dos EUA (Finnhub)" right={key ? us : 'falta a chave'} />
        <Row left="Ações e ETF da Europa" right="com atraso" />
        <Body mute>As bolsas europeias cobram pelos preços ao segundo. Esses ativos continuam com os preços recolhidos várias vezes por dia.</Body>
      </Card>
      <Card>
        <H3>{key ? 'A tua chave está guardada' : 'Ligar as ações dos EUA, de graça'}</H3>
        {key ? (
          <>
            <Body mute>Fica só neste dispositivo e não entra na cópia de segurança.</Body>
            <Button ghost title="Tirar a chave" onPress={() => save('').then(() => setMsg(''))} />
          </>
        ) : (
          <>
            <Body>1. Abre a Finnhub e cria uma conta gratuita.</Body>
            <Body>2. Copia o código que aparece em "API Key".</Body>
            <Body>3. Cola-o aqui.</Body>
            <Button ghost title="Abrir a Finnhub" onPress={() => Linking.openURL('https://finnhub.io/register')} />
            <TextInput value={value} onChangeText={setValue} placeholder="Cola aqui a chave" placeholderTextColor={t.mute} autoCapitalize="none" autoCorrect={false} secureTextEntry accessibilityLabel="Chave da Finnhub" style={[{ backgroundColor: t.surface, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: t.ink }, noOutline]} />
            <Button title="Ligar" onPress={connect} />
            <Body mute>O plano gratuito é só para uso pessoal. Esta chave só lê preços: não mexe em dinheiro nem na tua corretora.</Body>
          </>
        )}
        {msg ? <Text accessibilityRole="alert" style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{msg}</Text> : null}
      </Card>
    </ScrollView>
  );
}
