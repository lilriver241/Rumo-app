
import type { ColorValue } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

type P = { color: ColorValue; size?: number };
const base = (size: number, color: ColorValue) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export const PortfolioIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M4 19l5-6 4 3 7-9" />
    <Path d="M15 7h5v5" />
  </Svg>
);
export const SearchIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
  </Svg>
);
export const SignalIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M3 12h4l3-8 4 16 3-8h4" />
  </Svg>
);
export const BotIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Rect x={4} y={8} width={16} height={11} rx={3} />
    <Path d="M12 8V4M9 13v1M15 13v1M2 12v3M22 12v3" />
  </Svg>
);
export const ChatIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M4 5h16v11H10l-4 4v-4H4zM8 9.500h8M8 12.500h5" />
  </Svg>
);
export const BookIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14" />
  </Svg>
);
export const SettingsIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <Path d="M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
  </Svg>
);
export const StarIcon = ({ color, size = 24, filled }: P & { filled?: boolean }) => (
  <Svg {...base(size, color)} fill={filled ? (color as string) : 'none'}>
    <Path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z" />
  </Svg>
);
export const SwapIcon = ({ color, size = 24 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M7 4v14M3.500 7.500L7 4l3.500 3.500M17 20V6M13.500 16.500L17 20l3.500-3.500" />
  </Svg>
);
