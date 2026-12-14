import { Text, View } from 'react-native';
import { useTheme } from '@/theme';

/** Mostra texto com **negrito** e listas "- " (o formato que pedimos à IA). */
export function RichText({ text }: { text: string }) {
  const t = useTheme();
  const inline = (s: string, key: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <Text key={`${key}-${i}`} style={{ fontWeight: '700' }}>
          {part.slice(2, -2)}
        </Text>
      ) : (
        part.replace(/^#+\s*/, '')
      ),
    );
  const blocks = text.split(/\n{2,}/);
  return (
    <View style={{ gap: 10 }}>
      {blocks.map((b, bi) => {
        const lines = b.split('\n').filter((l) => l.trim());
        return (
          <View key={bi} style={{ gap: 4 }}>
            {lines.map((l, li) => {
              const bullet = /^\s*([-•*]|\d+\.)\s+/.exec(l);
              const body = bullet ? l.slice(bullet[0].length) : l;
              return bullet ? (
                <View key={li} style={{ flexDirection: 'row', gap: 8, paddingRight: 4 }}>
                  <Text style={{ color: t.brand, fontSize: 15, lineHeight: 22 }}>•</Text>
                  <Text style={{ color: t.ink, fontSize: 15, lineHeight: 22, flex: 1 }}>{inline(body, `${bi}-${li}`)}</Text>
                </View>
              ) : (
                <Text key={li} style={{ color: t.ink, fontSize: 15, lineHeight: 22 }}>
                  {inline(body, `${bi}-${li}`)}
                </Text>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
