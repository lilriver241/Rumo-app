import { useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useCandleColors } from '@/components/candles';
import { useTheme } from '@/theme';

/** Linha limpa, sem eixos: verde se subiu no período, vermelha se desceu. Arrasta para ver cada ponto. */
export function PriceLine({ values, height = 220, onScrub, label }: { values: number[]; height?: number; onScrub?: (i: number | null) => void; label: string }) {
  const t = useTheme();
  const col = useCandleColors();
  const [w, setW] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const left = useRef(0);
  const n = values.length;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = 14;
  const right = 8;
  const x = (i: number) => (n < 2 ? 0 : (i / (n - 1)) * (w - right));
  const y = (v: number) => (hi === lo ? height / 2 : pad + (1 - (v - lo) / (hi - lo)) * (height - 2 * pad));
  const color = n && values[n - 1] < values[0] ? col.down : col.up;

  const move = (e: GestureResponderEvent) => {
    if (n < 2 || w <= 0) return;
    const i = Math.max(0, Math.min(n - 1, Math.round(((e.nativeEvent.pageX - left.current) / (w - right)) * (n - 1))));
    setAt(i);
    onScrub?.(i);
  };
  const end = () => {
    setAt(null);
    onScrub?.(null);
  };
  const tip = at ?? n - 1;

  return (
    <View
      style={{ height, width: '100%' }}
      onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
      accessibilityLabel={label}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        left.current = e.nativeEvent.pageX - e.nativeEvent.locationX;
        move(e);
      }}
      onResponderMove={move}
      onResponderRelease={end}
      onResponderTerminationRequest={() => true}
      onResponderTerminate={end}
    >
      {w > 0 && n > 1 ? (
        <Svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} pointerEvents="none">
          <Line x1={0} x2={w} y1={y(values[0])} y2={y(values[0])} stroke={t.mute} strokeWidth={1} strokeDasharray="1 5" strokeLinecap="round" />
          <Path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {at != null ? <Line x1={x(at)} x2={x(at)} y1={0} y2={height} stroke={t.mute} strokeWidth={1} /> : null}
          <Circle cx={x(tip)} cy={y(values[tip])} r={4.5} fill={color} stroke={t.bg} strokeWidth={2} />
        </Svg>
      ) : null}
    </View>
  );
}
