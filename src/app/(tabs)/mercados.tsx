import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SearchField } from '@/components/asset-picker';
import { AssetRow, Badge, dayChange, openAsset } from '@/components/asset-row';
import { useCandleColors } from '@/components/candles';
import { Body, Button, Card, Chips, H3, LinkRow, Screen } from '@/components/ui';
import { money, signedPct } from '@/lib/format';
import { AssetSummary, searchAssets } from '@/lib/market';
import { useLive } from '@/state/live';
import { useMarketIndex } from '@/state/market';
import { useLiveKey } from '@/state/secrets';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

const KINDS = [
  { value: 'tudo', label: 'Tudo' },
  { value: 'fav', label: 'Favoritos' },
  { value: 'ETF', label: 'ETF' },
  { value: 'Ação', label: 'Ações' },
  { value: 'Cripto', label: 'Cripto' },
  { value: 'Índice', label: 'Índices' },
] as const;

function Mover({ a }: { a: AssetSummary }) {
  const t = useTheme();
  const col = useCandleColors();
  const c = dayChange(a) ?? 0;
  return (
    <Pressable onPress={() => openAsset(a.symbol)} accessibilityRole="button" accessibilityLabel={`${a.name}, ${signedPct(c)}`} style={{ width: 132, backgroundColor: t.surface, borderRadius: 16, padding: 14, gap: 6 }}>
      <View style={{ marginLeft: -2 }}>
        <Badge symbol={a.symbol} size={32} onSurface />
      </View>
      <Text numberOfLines={1} style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{a.name}</Text>
      <Text style={{ color: t.mute, fontSize: 13 }}>{money(a.last, a.currency)}</Text>
      <Text style={{ color: c >= 0 ? col.up : col.down, fontSize: 16, fontWeight: '700' }}>{signedPct(c)}</Text>
    </Pressable>
  );
}

export default function Mercados() {
  const t = useTheme();
  const { state } = useStore();
  const { data, error, reload } = useMarketIndex();
  const { crypto, us } = useLive();
  const { key } = useLiveKey();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('tudo');
  const adv = state.advanced;
  const assets = (data?.assets ?? []).filter((a) => adv || a.kind !== 'Índice');
  const list = searchAssets(assets, q).filter((a) => q.trim() || kind === 'tudo' || (kind === 'fav' ? state.favorites.includes(a.symbol) : a.kind === kind));
  // só ativos que se compram e com preço recente, para um feriado não aparecer como variação de hoje
  const newest = Math.max(0, ...assets.map((a) => a.time));
  const movers = assets.filter((a) => a.kind === 'Ação' && newest - a.time < 4 * 86400).sort((a, b) => Math.abs(dayChange(b) ?? 0) - Math.abs(dayChange(a) ?? 0)).slice(0, 8);

  return (
    <Screen title="Explorar">
      <SearchField value={q} onChange={setQ} />
      {!q.trim() ? <Chips options={adv ? KINDS : KINDS.filter((k) => k.value !== 'Índice').map((k) => (k.value === 'ETF' ? { ...k, label: 'Fundos' } : k.value === 'Ação' ? { ...k, label: 'Empresas' } : k))} value={kind} onChange={setKind} /> : null}
      {error && !data ? (
        <Card>
          <H3>Sem cotações</H3>
          <Body mute>Os preços não abriram. Confirma a ligação e tenta outra vez.</Body>
          <Button ghost title="Tentar outra vez" onPress={reload} />
        </Card>
      ) : null}
      {!data && !error ? <ActivityIndicator color={t.ink} /> : null}
      {adv && !q.trim() ? <LinkRow title="Gráficos do TradingView" onPress={() => router.push('/tradingview')} /> : null}
      {adv && data && kind === 'tudo' && !q.trim() ? (
        <Card>
          <H3>Maiores variações na última sessão</H3>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
            {movers.map((a) => <Mover key={a.symbol} a={a} />)}
          </ScrollView>
        </Card>
      ) : null}
      {data ? (
        <View>
          {list.map((a) => <AssetRow key={a.symbol} a={a} />)}
          {!list.length ? <Body mute>{kind === 'fav' && !q.trim() ? 'Ainda não tens favoritos. Abre um ativo e toca na estrela.' : 'Nenhum ativo encontrado.'}</Body> : null}
        </View>
      ) : null}
      {adv && data ? <Pressable onPress={() => router.push('/ao-vivo')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{`${crypto === 'ligado' ? '● Cripto ao vivo' : 'Cripto a ligar'} · ${us === 'ligado' ? 'EUA ao vivo' : key ? 'EUA a ligar' : 'Ligar ações dos EUA'} ›`}</Text></Pressable> : null}
      {data ? <Body mute>{`Preços de ${new Date(data.updatedAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}</Body> : null}
    </Screen>
  );
}
