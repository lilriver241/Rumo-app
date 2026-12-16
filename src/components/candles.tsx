import { useMemo, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Candle } from '@/lib/market';
import type { Signal } from '@/lib/strategy';
import { useTheme } from '@/theme';

const FONT = 'Inter, system-ui, -apple-system, Roboto, sans-serif';

export function useCandleColors() {
  const t = useTheme();
  const dark = t.bg !== '#ffffff';
  return { up: dark ? '#3fbf86' : '#1d8a58', down: dark ? '#ff7a66' : '#c8412d', ma1: dark ? '#f2b84b' : '#b7791f', ma2: dark ? '#9aa7ff' : '#4c51bf' };
}

const fmtDate = (t: number, long: boolean) =>
  new Date(t * 1000).toLocaleDateString('pt-PT', long ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'short', year: '2-digit' });

/**
 * Gráfico de velas com médias móveis, volume e RSI.
 * Toque/arraste no gráfico para ver os valores de cada dia.
 */
export function CandleChart({
  candles,
  ma1,
  ma2,
  rsi,
  maLabels,
  format,
  height = 300,
  mode = 'velas',
  signals = [],
}: {
  candles: Candle[];
  ma1: (number | null)[];
  ma2: (number | null)[];
  rsi: (number | null)[];
  maLabels: [string, string];
  format: (v: number) => string;
  height?: number;
  mode?: 'velas' | 'linha';
  /** Pontos onde a regra mudou: seta para cima é entrada, para baixo é saída. */
  signals?: Signal[];
}) {
  const t = useTheme();
  const col = useCandleColors();
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const n = candles.length;

  const padL = 4;
  // largura conforme o preço: "355,58 US$" precisa de mais espaço do que "4,69 €"
  const padR = Math.max(56, Math.ceil(Math.max(0, ...candles.map((c) => format(c[4]).length)) * 6.2) + 10); // eixo de preços à direita, como nas plataformas de trading
  const priceH = height;
  const volH = 44;
  const rsiH = 70;
  const gap = 10;
  const total = priceH + gap + volH + gap + rsiH + 18;
  const iw = Math.max(1, w - padL - padR);
  const step = iw / Math.max(n, 1);
  const x = (i: number) => padL + step * (i + 0.5);

  const { lo, hi, vMax } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    let vMax = 0;
    candles.forEach((c, i) => {
      lo = Math.min(lo, mode === 'linha' ? c[4] : c[3], ma1[i] ?? Infinity, ma2[i] ?? Infinity);
      hi = Math.max(hi, mode === 'linha' ? c[4] : c[2], ma1[i] ?? -Infinity, ma2[i] ?? -Infinity);
      vMax = Math.max(vMax, c[5]);
    });
    const pad = (hi - lo) * 0.06 || 1;
    return { lo: lo - pad, hi: hi + pad, vMax };
  }, [candles, ma1, ma2, mode]);

  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (priceH - 16);
  const volTop = priceH + gap;
  const rsiTop = volTop + volH + gap;
  const yr = (v: number) => rsiTop + (1 - v / 100) * rsiH;

  const ticks = [0, 1, 2, 3, 4].map((k) => lo + ((hi - lo) * (k + 0.5)) / 5);
  const line = (vals: (number | null)[], fy: (v: number) => number) => {
    let d = '';
    let pen = false;
    vals.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${fy(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  const xLabels = n > 1 ? [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1] : [];
  const longRange = n > 1 && candles[n - 1][0] - candles[0][0] > 200 * 86400;

  const onTouch = (e: GestureResponderEvent) => {
    const lx = e.nativeEvent.locationX;
    const i = Math.round((lx - padL) / step - 0.5);
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  // cada sinal cai na última vela que começa até essa data (nas velas semanais, a da própria semana)
  const marks = signals.flatMap((s) => {
    if (!n || s.time < candles[0][0]) return [];
    let i = n - 1;
    while (i > 0 && candles[i][0] > s.time) i--;
    return [{ i, side: s.side }];
  });

  const h = hover ?? n - 1;
  const hc = candles[h];
  const prev = candles[h - 1];
  const chg = hc && prev ? (hc[4] / prev[4] - 1) * 100 : null;

  return (
    <View>
      {hc ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 2, marginBottom: 8, minHeight: 36 }}>
          <Text style={{ color: t.mute, fontSize: 12 }}>{fmtDate(hc[0], true)}</Text>
          <Text style={{ color: t.ink, fontSize: 12 }}>A {format(hc[1])}</Text>
          <Text style={{ color: t.ink, fontSize: 12 }}>Máx {format(hc[2])}</Text>
          <Text style={{ color: t.ink, fontSize: 12 }}>Mín {format(hc[3])}</Text>
          <Text style={{ color: t.ink, fontSize: 12, fontWeight: '600' }}>F {format(hc[4])}</Text>
          {chg != null ? <Text style={{ color: chg >= 0 ? col.up : col.down, fontSize: 12, fontWeight: '600' }}>{`${chg >= 0 ? '+' : ''}${chg.toFixed(2).replace('.', ',')}%`}</Text> : null}
          {ma1[h] != null ? <Text style={{ color: col.ma1, fontSize: 12 }}>{`${maLabels[0]} ${format(ma1[h]!)}`}</Text> : null}
          {ma2[h] != null ? <Text style={{ color: col.ma2, fontSize: 12 }}>{`${maLabels[1]} ${format(ma2[h]!)}`}</Text> : null}
        </View>
      ) : null}
      <View
        onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width))}
        style={{ height: total, width: '100%', overflow: 'hidden' }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={() => setHover(null)}
        onResponderTerminationRequest={() => true}
        onResponderTerminate={() => setHover(null)}
        accessibilityLabel={`Gráfico de ${n} períodos. Último fecho ${hc ? format(hc[4]) : ''}`}
      >
        {w > 0 && n > 0 ? (
          <Svg width="100%" height={total} viewBox={`0 0 ${w} ${total}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            {ticks.map((v) => (
              <G key={v}>
                <Line x1={padL} x2={padL + iw} y1={y(v)} y2={y(v)} stroke={t.rule} strokeWidth={1} />
                <SvgText x={w - 4} y={y(v) + 4} fontSize={10} fill={t.mute} textAnchor="end" fontFamily={FONT}>
                  {format(v)}
                </SvgText>
              </G>
            ))}
            {mode === 'linha' ? (
              <Path d={line(candles.map((c) => c[4]), y)} stroke={t.brand} strokeWidth={2} fill="none" strokeLinejoin="round" />
            ) : (
              candles.map((c, i) => {
                const up = c[4] >= c[1];
                const color = up ? col.up : col.down;
                const bw = Math.max(1, step * 0.65);
                const top = y(Math.max(c[1], c[4]));
                const bh = Math.max(1, Math.abs(y(c[1]) - y(c[4])));
                return (
                  <G key={c[0]}>
                    <Line x1={x(i)} x2={x(i)} y1={y(c[2])} y2={y(c[3])} stroke={color} strokeWidth={1} />
                    <Rect x={x(i) - bw / 2} y={top} width={bw} height={bh} fill={color} />
                  </G>
                );
              })
            )}
            <Path d={line(ma1, y)} stroke={col.ma1} strokeWidth={1.5} fill="none" />
            <Path d={line(ma2, y)} stroke={col.ma2} strokeWidth={1.5} fill="none" />
            {marks.map(({ i, side }) => {
              const inn = side === 'entrada';
              const c = candles[i];
              const tip = inn ? Math.min(priceH - 12, y(mode === 'linha' ? c[4] : c[3]) + 4) : Math.max(12, y(mode === 'linha' ? c[4] : c[2]) - 4);
              const b = tip + (inn ? 11 : -11);
              return <Path key={`s${i}${side}`} d={`M${x(i)},${tip}L${x(i) - 7},${b}L${x(i) + 7},${b}Z`} fill={inn ? col.up : col.down} stroke={t.bg} strokeWidth={1.5} />;
            })}
            {/* último preço */}
            <Line x1={padL} x2={padL + iw} y1={y(candles[n - 1][4])} y2={y(candles[n - 1][4])} stroke={t.brand} strokeWidth={1} strokeDasharray="3 3" />
            <Rect x={padL + iw + 2} y={y(candles[n - 1][4]) - 9} width={padR - 4} height={18} rx={3} fill={t.brand} />
            <SvgText x={w - 4} y={y(candles[n - 1][4]) + 4} fontSize={10} fill={t.bg} textAnchor="end" fontWeight="600" fontFamily={FONT}>
              {format(candles[n - 1][4])}
            </SvgText>

            {/* volume */}
            <SvgText x={padL} y={volTop + 10} fontSize={10} fill={t.mute} fontFamily={FONT}>
              Volume
            </SvgText>
            {vMax > 0
              ? candles.map((c, i) => {
                  const vh = (c[5] / vMax) * volH;
                  return <Rect key={`v${c[0]}`} x={x(i) - Math.max(0.5, step * 0.325)} y={volTop + volH - vh} width={Math.max(1, step * 0.65)} height={vh} fill={c[4] >= c[1] ? col.up : col.down} opacity={0.45} />;
                })
              : null}

            {/* RSI */}
            <Rect x={padL} y={yr(70)} width={iw} height={yr(30) - yr(70)} fill={t.brand} opacity={0.07} />
            {[30, 70].map((v) => (
              <G key={`r${v}`}>
                <Line x1={padL} x2={padL + iw} y1={yr(v)} y2={yr(v)} stroke={t.rule} strokeWidth={1} strokeDasharray="3 3" />
                <SvgText x={w - 4} y={yr(v) + 4} fontSize={10} fill={t.mute} textAnchor="end" fontFamily={FONT}>
                  {v}
                </SvgText>
              </G>
            ))}
            <Path d={line(rsi, yr)} stroke={t.brand} strokeWidth={1.5} fill="none" />
            <SvgText x={padL} y={rsiTop + 10} fontSize={10} fill={t.mute} fontFamily={FONT}>
              {`RSI 14${rsi[h] != null ? `  ${rsi[h]!.toFixed(0)}` : ''}`}
            </SvgText>

            {xLabels.map((i) => (
              <SvgText key={`x${i}`} x={x(i)} y={total - 4} fontSize={10} fill={t.mute} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontFamily={FONT}>
                {longRange ? fmtDate(candles[i][0], false) : new Date(candles[i][0] * 1000).toLocaleDateString('pt-PT', { day: 'numeric', month: 'numeric' })}
              </SvgText>
            ))}

            {hover != null ? (
              <G>
                <Line x1={x(hover)} x2={x(hover)} y1={0} y2={total - 16} stroke={t.ink} strokeWidth={1} strokeDasharray="2 3" opacity={0.6} />
                <Line x1={padL} x2={padL + iw} y1={y(candles[hover][4])} y2={y(candles[hover][4])} stroke={t.ink} strokeWidth={1} strokeDasharray="2 3" opacity={0.6} />
              </G>
            ) : null}
          </Svg>
        ) : null}
      </View>
    </View>
  );
}

/** Mini gráfico de linha para listas. */
export function Sparkline({ values, width = 72, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const col = useCandleColors();
  if (values.length < 2) return <View style={{ width, height }} />;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = (i: number) => (i / (values.length - 1)) * (width - 2) + 1;
  const y = (v: number) => (hi === lo ? height / 2 : 2 + (1 - (v - lo) / (hi - lo)) * (height - 4));
  const up = values[values.length - 1] >= values[0];
  return (
    <Svg width={width} height={height}>
      <Path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')} stroke={up ? col.up : col.down} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}
