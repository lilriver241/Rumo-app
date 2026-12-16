import { router } from 'expo-router';
import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';

/** Voltar. Se a app recarregou nesta página e não há para onde voltar, leva à Carteira em vez de deixar a pessoa presa. */
export function BackButton() {
  const t = useTheme();
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={8} style={({ pressed }) => ({ width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={t.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M15 5l-7 7 7 7" />
      </Svg>
    </Pressable>
  );
}
