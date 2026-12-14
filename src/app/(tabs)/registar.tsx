import { Redirect } from 'expo-router';

// Separador "falso": o botão central abre o registo por cima, nunca chega a mostrar este ecrã.
export default function Registar() {
  return <Redirect href="/nova-despesa" />;
}
