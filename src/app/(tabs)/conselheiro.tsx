import { router } from 'expo-router';
import { AiChat } from '@/components/ai-chat';
import { Body, LinkRow, Screen } from '@/components/ui';
import { useUserContext } from '@/state/user-context';

const QUESTIONS = ['Por onde começo?', 'O que tenho é arriscado?', 'Tenho 500 €. Que opções comparo?', 'Os meus bots estão a compensar?'];

export default function Conselheiro() {
  const context = useUserContext();
  return (
    <Screen title="Perguntar">
      <AiChat
        title="Toca numa pergunta"
        quick={QUESTIONS}
        placeholder="Escreve a tua pergunta"
        firstMessage={(q) => `Situação da pessoa na app Rumo, hoje:\n${context()}\n\nPedido: ${q}`}
      />
      <LinkRow title="Aprender o básico" onPress={() => router.push('/aprender')} />
      <Body mute>A IA pode errar.</Body>
    </Screen>
  );
}
