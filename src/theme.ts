import { Platform, useColorScheme } from 'react-native';

// Preto e branco, com cor só para ganhos, perdas e avisos.
const light = {
  bg: '#ffffff',
  surface: '#f2f2f3',
  ink: '#0b0b0c',
  mute: '#66666c',
  rule: '#e6e6e8',
  brand: '#0b0b0c',
  brandBg: '#0b0b0c',
  onBrand: '#ffffff',
  warn: '#b4441f',
};

const dark: typeof light = {
  bg: '#0b0b0c',
  surface: '#1b1b1e',
  ink: '#ffffff',
  mute: '#9c9ca3',
  rule: '#2a2a2e',
  brand: '#ffffff',
  brandBg: '#1b1b1e',
  onBrand: '#ffffff',
  warn: '#ff8a65',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Letra dos títulos e dos valores grandes. */
export const display = Platform.select({ web: 'Inter, system-ui, -apple-system, sans-serif', default: undefined });

/** Tira o contorno do browser nos campos (a borda do próprio campo já mostra o foco). */
export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {};
