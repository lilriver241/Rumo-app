
import type { ColorValue } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

type P = { color: ColorValue; size?: number };
const base = (size: number, color: ColorValue) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export const HomeIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </Svg>
);
export const WalletIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Rect x={3} y={5} width={18} height={14} rx={2} />
    <Path d="M3 10h18M7 15h4" />
  </Svg>
);
export const HouseIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M4 21V10l8-6 8 6v11M9 21v-6h6v6" />
  </Svg>
);
export const GrowIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M4 19l5-6 4 3 7-9" />
    <Path d="M15 7h5v5" />
  </Svg>
);
export const FlagIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Svg>
);
