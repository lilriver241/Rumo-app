import { Redirect } from 'expo-router';

/** O botão do meio abre o simulador ou o registo; este caminho só existe para o separador. */
export default function Negociar() {
  return <Redirect href="/simular" />;
}
