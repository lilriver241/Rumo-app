import { aboutAsset, easyName, easyNote } from '@/lib/about';
import { useStore } from '@/state/store';

/** Nome e descrição a mostrar: fáceis por defeito, oficiais no modo avançado. */
export function useNames() {
  const { advanced } = useStore().state;
  return {
    name: (symbol: string, official: string) => (advanced ? official : easyName(symbol, official)),
    note: (symbol: string, kind?: string) => (advanced ? aboutAsset(symbol, kind) : easyNote(symbol, kind)),
  };
}
