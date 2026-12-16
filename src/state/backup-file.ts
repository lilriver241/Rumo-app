import { Platform, Share } from 'react-native';

/** Entrega o ficheiro à pessoa. No telemóvel abre a folha de partilha (Ficheiros, email…); no computador descarrega. */
export async function saveFile(name: string, text: string): Promise<'guardado' | 'cancelado'> {
  if (Platform.OS !== 'web') {
    const r = await Share.share({ title: name, message: text });
    return r.action === Share.dismissedAction ? 'cancelado' : 'guardado';
  }
  const file = new File([text], name, { type: 'application/json' });
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'guardado';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelado';
      // sem partilha de ficheiros: descarrega
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'guardado';
}

/** Partilha texto; onde não houver partilha, copia. */
export async function shareText(text: string): Promise<'partilhado' | 'copiado' | 'cancelado' | 'falhou'> {
  try {
    if (Platform.OS !== 'web') {
      const r = await Share.share({ message: text });
      return r.action === Share.dismissedAction ? 'cancelado' : 'partilhado';
    }
    if (navigator.share) {
      await navigator.share({ text });
      return 'partilhado';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelado';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copiado';
  } catch {
    return 'falhou';
  }
}

/** Copia o texto; no iOS/Android nativos, onde não há acesso direto, abre a partilha. */
export async function copyText(text: string): Promise<boolean> {
  if (Platform.OS !== 'web') return ['partilhado', 'copiado'].includes(await shareText(text));
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
