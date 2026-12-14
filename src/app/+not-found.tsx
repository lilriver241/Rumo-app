import { Redirect } from 'expo-router';

/** Qualquer caminho desconhecido (ex.: quando a app web é servida noutra pasta) volta ao Início. */
export default function NotFound() {
  return <Redirect href="/" />;
}
