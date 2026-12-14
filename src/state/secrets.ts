import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

// A chave da API da Anthropic fica só neste dispositivo (nunca no código nem no GitHub).
const KEY = 'rumo:anthropic-key';

let current: string | null = null;
let ready = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const loading = AsyncStorage.getItem(KEY).then((v) => {
  current = v;
  ready = true;
  notify();
});

export function useApiKey() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((x) => x + 1);
    listeners.add(l);
    if (!ready) loading.then(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const save = async (v: string) => {
    const clean = v.trim();
    if (clean) await AsyncStorage.setItem(KEY, clean);
    else await AsyncStorage.removeItem(KEY);
    current = clean || null;
    notify();
  };
  return { key: current, loaded: ready, save };
}
