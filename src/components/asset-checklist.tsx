import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SearchField } from '@/components/asset-picker';
import { Badge } from '@/components/asset-row';
import { Body } from '@/components/ui';
import { searchAssets } from '@/lib/market';
import { useMarketIndex } from '@/state/market';
import { useNames } from '@/state/names';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Escolha de vários ativos: mostra os favoritos e os escolhidos, e o resto pela pesquisa. */
export function AssetChecklist({ value, onChange, max }: { value: string[]; onChange: (symbols: string[]) => void; max: number }) {
  const t = useTheme();
  const { state } = useStore();
  const n = useNames();
  const { data: index } = useMarketIndex();
  const [q, setQ] = useState('');
  const tradable = (index?.assets ?? []).filter((a) => a.kind !== 'Índice');
  const list = q.trim() ? searchAssets(tradable, q).slice(0, 6) : tradable.filter((a) => state.favorites.includes(a.symbol) || value.includes(a.symbol));
  const full = value.length >= max;
  return (
    <>
      <SearchField value={q} onChange={setQ} />
      <View>
        {list.map((a) => {
          const on = value.includes(a.symbol);
          return (
            <Pressable key={a.symbol} disabled={!on && full} onPress={() => onChange(on ? value.filter((x) => x !== a.symbol) : [...value, a.symbol])} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: !on && full }} accessibilityLabel={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, opacity: !on && full ? 0.4 : 1 }}>
              <Badge symbol={a.symbol} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>{n.name(a.symbol, a.name)}</Text>
                <Text style={{ color: t.mute, fontSize: 13 }}>{n.note(a.symbol, a.kind)}</Text>
              </View>
              <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? t.ink : t.mute, backgroundColor: on ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Text style={{ color: t.bg, fontSize: 14, fontWeight: '700' }}>✓</Text> : null}
              </View>
            </Pressable>
          );
        })}
        {q.trim() && !list.length ? <Body mute>Nenhum ativo com esse nome.</Body> : null}
      </View>
      {full ? <Body mute>{`Já tens ${max}, que é o máximo.`}</Body> : null}
    </>
  );
}
