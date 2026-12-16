import { router } from 'expo-router';
import { AiChat } from '@/components/ai-chat';
import { Body, Button, Screen } from '@/components/ui';
import { useUserContext } from '@/state/user-context';

const QUESTIONS = ['Que riscos tem a minha carteira que eu não estou a ver?', 'Os meus bots estão a compensar?', 'Tenho 500 € para investir. Que opções devo comparar?', 'O que devo testar antes de investir a sério?'];

export default function Conselheiro() {
  const context = useUserContext();
  return (
    <Screen title="Conselheiro">
      <Body>Conhece a tua carteira, os teus bots e os teus favoritos. Dá-te caminhos com argumentos a favor e contra. A decisão é tua.</Body>
      <AiChat
        title="O que queres saber?"
        quick={QUESTIONS}
        placeholder="Escreve a tua pergunta"
        intro="Com uma chave da Anthropic, a conversa acontece aqui dentro e com notícias recentes."
        firstMessage={(q) => `Situação da pessoa na app Rumo, hoje:\n${context()}\n\nPedido: ${q}`}
      />
      <Button ghost title="Aprender: artigos e podcasts" onPress={() => router.push('/aprender')} />
      <Body mute>A IA pode errar e não conhece a tua situação toda. Confirma os números antes de investires.</Body>
    </Screen>
  );
}
