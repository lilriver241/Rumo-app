import { router } from 'expo-router';
import { AiChat } from '@/components/ai-chat';
import { Body, LinkRow, Screen } from '@/components/ui';
import { useUserContext } from '@/state/user-context';

const QUESTIONS = ['Que riscos tem a minha carteira que eu não estou a ver?', 'Os meus bots estão a compensar?', 'Tenho 500 € para investir. Que opções devo comparar?', 'O que devo testar antes de investir a sério?'];

export default function Conselheiro() {
  const context = useUserContext();
  return (
    <Screen title="Pergunta à IA">
      <AiChat
        title="Escolhe uma pergunta"
        quick={QUESTIONS}
        placeholder="Escreve a tua pergunta"
        firstMessage={(q) => `Situação da pessoa na app Rumo, hoje:\n${context()}\n\nPedido: ${q}`}
      />
      <LinkRow title="Aprender o básico" note="Artigos curtos e podcasts" onPress={() => router.push('/aprender')} />
      <Body mute>A IA pode errar e não conhece a tua situação toda. Confirma os números antes de investires.</Body>
    </Screen>
  );
}
