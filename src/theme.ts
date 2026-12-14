import { Platform, useColorScheme } from 'react-native';

const light = {
  bg: '#ffffff',
  surface: '#f3f6f6',
  ink: '#14161a',
  mute: '#5b6168',
  rule: '#e2e5e8',
  brand: '#0b5d63',
  brandBg: '#0b5d63',
  onBrand: '#ffffff',
  warn: '#b4441f',
};

const dark: typeof light = {
  bg: '#0d1416',
  surface: '#131f23',
  ink: '#e8eef0',
  mute: '#9aa8ad',
  rule: '#22313a',
  brand: '#4fb3ba',
  brandBg: '#0f4a4f',
  onBrand: '#ffffff',
  warn: '#ff8a65',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const serif = 'Georgia';

/** Tira o contorno do browser nos campos (a borda do próprio campo já mostra o foco). */
export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {};
