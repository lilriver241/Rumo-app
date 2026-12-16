import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/** Uma chave guardada só neste dispositivo (nunca no código, no GitHub nem na cópia de segurança). */
function secret(storageKey: string) {
  let current: string | null = null;
  let ready = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  const loading = AsyncStorage.getItem(storageKey)
    .then((v) => {
      current = v;
    })
    .catch(() => {})
    .then(() => {
      ready = true;
      notify();
    });
  const save = async (v: string) => {
    const clean = v.trim();
    if (clean) await AsyncStorage.setItem(storageKey, clean);
    else await AsyncStorage.removeItem(storageKey);
    current = clean || null;
    notify();
  };
  return function useSecret() {
    const [, force] = useState(0);
    useEffect(() => {
      const l = () => force((x) => x + 1);
      listeners.add(l);
      if (!ready) loading.then(l);
      return () => {
        listeners.delete(l);
      };
    }, []);
    return { key: current, loaded: ready, save };
  };
}

export const useApiKey = secret('rumo:anthropic-key');
export const useLiveKey = secret('rumo:finnhub-key');
