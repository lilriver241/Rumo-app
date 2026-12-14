import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Body, Card, H3 } from '@/components/ui';
import { ARTICLES, Article, CATEGORIES, PODCASTS, spotifySearch } from '@/lib/learn';
import { useTheme } from '@/theme';

function ArticleRow({ a, first }: { a: Article; first: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/aprender/[id]', params: { id: a.id } })}
      accessibilityRole="button"
      style={({ pressed }) => ({ paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: t.rule, opacity: pressed ? 0.6 : 1, gap: 4 })}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600', flex: 1 }}>{a.title}</Text>
        <Text style={{ color: t.mute, fontSize: 12 }}>{`${a.minutes} min`}</Text>
      </View>
      <Text style={{ color: t.mute, fontSize: 14, lineHeight: 20 }}>{a.summary}</Text>
    </Pressable>
  );
}

export function Aprender() {
  const t = useTheme();
  const [cat, setCat] = useState<Article['category'] | 'Tudo'>('Tudo');
  const list = cat === 'Tudo' ? ARTICLES : ARTICLES.filter((a) => a.category === cat);
  const featured = ARTICLES[0];
  return (
    <>
      <Pressable onPress={() => router.push({ pathname: '/aprender/[id]', params: { id: featured.id } })} accessibilityRole="button">
        <Card hero>
          <Text style={{ color: '#ffffffcc', fontSize: 13 }}>Começa por aqui</Text>
          <Text style={{ color: '#fff', fontSize: 22, fontFamily: 'Georgia' }}>{featured.title}</Text>
          <Text style={{ color: '#ffffffdd', fontSize: 15, lineHeight: 21 }}>{featured.summary}</Text>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Ler ›</Text>
        </Card>
      </Pressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(['Tudo', ...CATEGORIES] as const).map((c) => {
          const on = c === cat;
          return (
            <Pressable key={c} onPress={() => setCat(c)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingHorizontal: 12, minHeight: 34, justifyContent: 'center', borderRadius: 17, backgroundColor: on ? t.brand : 'transparent', borderWidth: 1, borderColor: on ? t.brand : t.rule }}>
              <Text style={{ color: on ? t.bg : t.ink, fontWeight: '600', fontSize: 13 }}>{c}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <H3>Artigos</H3>
        <View>
          {list.map((a, i) => (
            <ArticleRow key={a.id} a={a} first={i === 0} />
          ))}
        </View>
      </Card>

      <Card>
        <H3>Podcasts portugueses</H3>
        <Body mute>Para ouvir no carro ou no ginásio. Abrem no Spotify.</Body>
        <View>
          {PODCASTS.map((p, i) => (
            <Pressable
              key={p.name}
              onPress={() => Linking.openURL(spotifySearch(p.name))}
              accessibilityRole="link"
              accessibilityLabel={`Ouvir ${p.name} no Spotify`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.rule, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: t.brand, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: t.bg, fontSize: 16 }}>▶</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>{p.name}</Text>
                <Text style={{ color: t.mute, fontSize: 13 }}>{`${p.who} · ${p.about}`}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </Card>
    </>
  );
}
