import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Sparkline, useCandleColors } from '@/components/candles';
import { Aprender } from '@/components/aprender';
import { Carteira } from '@/components/carteira';
import { Comparador } from '@/components/comparador';
import { Sinais } from '@/components/sinais';
import { Body, Card, H3, Segmented, Screen } from '@/components/ui';
import { money, signedPct } from '@/lib/format';
import { AssetSummary } from '@/lib/market';
import { useMarketIndex } from '@/state/market';
import { useApiKey } from '@/state/secrets';
import { useTheme } from '@/theme';

const GROUPS = ['ETF', 'Índice', 'Ação', 'Cripto'];
const GROUP_LABEL: Record<string, string> = { ETF: 'ETF', Índice: 'Índices', Ação: 'Ações', Cripto: 'Cripto' };

function AssetRow({ a }: { a: AssetSummary }) {
  const t = useTheme();
  const col = useCandleColors();
  const chg = a.prevClose ? (a.last / a.prevClose - 1) * 100 : null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/ativo/[symbol]', params: { symbol: a.symbol, file: a.file } })}
      accessibilityRole="button"
      accessibilityLabel={`${a.name}, ${money(a.last, a.currency)}, ${signedPct(chg)} hoje`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: t.rule, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }} numberOfLines={2}>
          {a.name}
        </Text>
        <Text style={{ color: t.mute, fontSize: 12 }}>{a.symbol}</Text>
      </View>
      <Sparkline values={a.spark} width={56} />
      <View style={{ alignItems: 'flex-end', minWidth: 86 }}>
        <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{money(a.last, a.currency)}</Text>
        <Text style={{ color: chg == null ? t.mute : chg >= 0 ? col.up : col.down, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{signedPct(chg)}</Text>
      </View>
    </Pressable>
  );
}

function Mercados() {
  const t = useTheme();
  const { data, error, loading, reload } = useMarketIndex();
  const { key, loaded } = useApiKey();
  return (
    <>
      <Link href="/ia" asChild>
        <Pressable accessibilityRole="button">
          <Card hero>
            <Text style={{ color: '#ffffffcc', fontSize: 13 }}>Assistente de IA</Text>
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>
              {!loaded ? ' ' : key ? 'Ligado. Abre um ativo e toca em "Analisar com IA".' : 'Liga a IA para teres análises de cada ativo.'}
            </Text>
            <Text style={{ color: '#fff', fontWeight: '600' }}>{key ? 'Definições ›' : 'Configurar ›'}</Text>
          </Card>
        </Pressable>
      </Link>

      {loading && !data ? (
        <Card>
          <ActivityIndicator color={t.brand} />
          <Body mute>A carregar cotações…</Body>
        </Card>
      ) : null}
      {error && !data ? (
        <Card>
          <H3>Ainda sem cotações</H3>
          <Body mute>As cotações são atualizadas várias vezes por dia. Se acabaste de instalar, volta daqui a pouco.</Body>
          <Pressable onPress={reload} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ color: t.brand, fontWeight: '600' }}>Tentar outra vez</Text>
          </Pressable>
        </Card>
      ) : null}

      {data
        ? GROUPS.map((g) => {
            const list = data.assets.filter((a) => a.kind === g);
            if (!list.length) return null;
            return (
              <Card key={g}>
                <H3>{GROUP_LABEL[g]}</H3>
                <View>{list.map((a) => <AssetRow key={a.symbol} a={a} />)}</View>
              </Card>
            );
          })
        : null}
      {data ? (
        <Body mute>
          {`Preços do Yahoo Finance, com atraso, recolhidos a ${new Date(data.updatedAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. Para seguir outro ativo, pede-me para o juntar à lista.`}
        </Body>
      ) : null}
    </>
  );
}

const TITLES = { mercados: 'Mercados', sinais: 'Sinais', carteira: 'A tua carteira', aprender: 'Aprender', comparar: 'Onde rende mais a mesma poupança' };
type Vista = keyof typeof TITLES;

export default function Investir() {
  const { vista, conta } = useLocalSearchParams<{ vista?: string; conta?: string }>();
  const [tab, setTab] = useState<Vista>('mercados');
  useEffect(() => {
    if (vista && vista in TITLES) setTab(vista as Vista);
  }, [vista]);
  return (
    <Screen kicker="Investir" title={TITLES[tab]}>
      <Segmented
        compact
        options={[
          { value: 'mercados', label: 'Mercados' },
          { value: 'sinais', label: 'Sinais' },
          { value: 'carteira', label: 'Carteira' },
          { value: 'aprender', label: 'Aprender' },
          { value: 'comparar', label: 'Comparar' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'mercados' ? <Mercados /> : tab === 'sinais' ? <Sinais /> : tab === 'carteira' ? <Carteira conta={conta === 'simulada' || conta === 'real' ? conta : undefined} /> : tab === 'aprender' ? <Aprender /> : <Comparador />}
    </Screen>
  );
}
