import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Badge } from '@/components/asset-row';
import { money } from '@/lib/format';
import { AssetSummary, searchAssets } from '@/lib/market';
import { useNames } from '@/state/names';
import { noOutline, useTheme } from '@/theme';

export function SearchField({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const t = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      autoFocus={autoFocus}
      placeholder="Procurar: Apple, ouro, banco…"
      placeholderTextColor={t.mute}
      autoCorrect={false}
      accessibilityLabel="Procurar ativo"
      style={[{ backgroundColor: t.surface, borderRadius: 12, minHeight: 46, paddingHorizontal: 14, fontSize: 16, color: t.ink }, noOutline]}
    />
  );
}

/** Mostra o ativo escolhido e, ao tocar, uma pesquisa para o trocar. `first` aparece no topo enquanto não se escreve. */
export function AssetPicker({ assets, value, onChange, first }: { assets: AssetSummary[]; value: string | null; onChange: (symbol: string) => void; first: string[] }) {
  const t = useTheme();
  const n = useNames();
  const chosen = assets.find((a) => a.symbol === value);
  const [open, setOpen] = useState(!chosen);
  const [q, setQ] = useState('');
  const list = q.trim() ? searchAssets(assets, q).slice(0, 8) : assets.filter((a) => first.includes(a.symbol)).slice(0, 8);
  const row = (a: AssetSummary, onPress: () => void, right: string) => (
    <Pressable key={a.symbol} onPress={onPress} accessibilityRole="button" accessibilityLabel={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
      <Badge symbol={a.symbol} size={36} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>{n.name(a.symbol, a.name)}</Text>
        <Text numberOfLines={1} style={{ color: t.mute, fontSize: 13 }}>{`${money(a.last, a.currency)} · ${n.note(a.symbol, a.kind)}`}</Text>
      </View>
      <Text style={{ color: t.mute, fontSize: 14, fontWeight: '600' }}>{right}</Text>
    </Pressable>
  );
  if (chosen && !open) return row(chosen, () => setOpen(true), 'Trocar');
  return (
    <View style={{ gap: 6 }}>
      <SearchField value={q} onChange={setQ} />
      {list.map((a) =>
        row(
          a,
          () => {
            onChange(a.symbol);
            setOpen(false);
            setQ('');
          },
          '',
        ),
      )}
      {q.trim() && !list.length ? <Text style={{ color: t.mute, fontSize: 14, paddingVertical: 8 }}>Nenhum ativo com esse nome. O Rumo só tem os ativos da lista dos Mercados.</Text> : null}
    </View>
  );
}
