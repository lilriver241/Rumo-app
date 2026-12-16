import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Sparkline, useCandleColors } from '@/components/candles';
import { money, signedPct } from '@/lib/format';
import { AssetSummary } from '@/lib/market';
import { useNames } from '@/state/names';
import { useTheme } from '@/theme';

/** Círculo com as iniciais do símbolo (não usamos logótipos de empresas). */
export function Badge({ symbol, size = 40, onSurface }: { symbol: string; size?: number; onSurface?: boolean }) {
  const t = useTheme();
  const text = symbol.replace('^', '').split(/[.-]/)[0].slice(0, 4);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: onSurface ? t.bg : t.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.ink, fontWeight: '700', fontSize: size * (text.length > 3 ? 0.26 : 0.3) }}>{text}</Text>
    </View>
  );
}

export function ListRow({ symbol, title, note, value, change, middle, onPress }: { symbol: string; title: string; note?: string; value: string; change?: number | null; middle?: ReactNode; onPress: () => void }) {
  const t = useTheme();
  const col = useCandleColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${value}${change == null ? '' : `, ${signedPct(change)}`}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}>
      <Badge symbol={symbol} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={2} style={{ color: t.ink, fontSize: 16, lineHeight: 20, fontWeight: '600' }}>{title}</Text>
        {note ? <Text numberOfLines={1} style={{ color: t.mute, fontSize: 13 }}>{note}</Text> : null}
      </View>
      {middle}
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Text>
        {change != null ? <Text style={{ color: change >= 0 ? col.up : col.down, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{signedPct(change)}</Text> : null}
      </View>
    </Pressable>
  );
}

export const dayChange = (a: AssetSummary) => (a.prevClose ? (a.last / a.prevClose - 1) * 100 : null);
export const openAsset = (symbol: string) => router.push({ pathname: '/ativo/[symbol]', params: { symbol } });

export function AssetRow({ a }: { a: AssetSummary }) {
  const n = useNames();
  return <ListRow symbol={a.symbol} title={n.name(a.symbol, a.name)} note={n.note(a.symbol, a.kind)} value={money(a.last, a.currency)} change={dayChange(a)} middle={<Sparkline values={a.spark} width={44} height={24} />} onPress={() => openAsset(a.symbol)} />;
}
