import { ReactNode, useState } from 'react';
import { LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme';

function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

const FONT = 'Inter, system-ui, -apple-system, Roboto, sans-serif';

const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= v) ?? v;
};

export interface Series {
  label: string;
  values: number[];
  color: string;
  dashed?: boolean;
}

/**
 * Gráfico de linhas simples. Cada série é rotulada na ponta da linha (sem legenda).
 * `target` desenha uma linha horizontal de referência.
 */
export function LineChart({
  series,
  xLabels,
  yFormat,
  target,
  height = 200,
  yMin,
  marker,
}: {
  series: Series[];
  xLabels: { index: number; label: string }[];
  yFormat: (v: number) => string;
  target?: { value: number; label: string };
  height?: number;
  yMin?: number;
  /** Linha vertical a marcar um momento (ex.: quando se atinge a meta). */
  marker?: { index: number; label: string };
}) {
  const t = useTheme();
  const [w, onLayout] = useWidth();
  const n = Math.max(...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values).concat(target ? [target.value] : []);
  const lo = yMin ?? 0;
  const hi = niceMax(Math.max(...all));
  const padL = 8;
  const padR = 10;
  const padT = 14;
  const padB = 24;
  const iw = Math.max(1, w - padL - padR);
  const ih = height - padT - padB;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const y = (v: number) => padT + ih - ((v - lo) / (hi - lo)) * ih;
  const ticks = [lo, lo + (hi - lo) / 2, hi];

  // rótulos das pontas sem sobreposição
  const ends = series.map((s) => ({ s, y: y(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 30) ends[i].y = ends[i - 1].y + 30;

  return (
    <View onLayout={onLayout} style={{ height, width: '100%', overflow: 'hidden' }}>
      {w > 0 ? (
        <Svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {ticks.map((v) => (
            <Line key={v} x1={padL} x2={padL + iw} y1={y(v)} y2={y(v)} stroke={t.rule} strokeWidth={1} />
          ))}
          {ticks.map((v) => (
            <SvgText fontFamily={FONT} key={`l${v}`} x={padL + 2} y={y(v) - 4} fontSize={11} fill={t.mute}>
              {yFormat(v)}
            </SvgText>
          ))}
          {target ? (
            <>
              <Line x1={padL} x2={padL + iw} y1={y(target.value)} y2={y(target.value)} stroke={t.warn} strokeWidth={1.5} strokeDasharray="5 4" />
              <SvgText fontFamily={FONT} x={padL + iw / 2} y={y(target.value) - 6} fontSize={11} fill={t.warn} fontWeight="600" textAnchor="middle">
                {target.label}
              </SvgText>
            </>
          ) : null}
          {marker && marker.index < n ? (
            <>
              <Line x1={x(marker.index)} x2={x(marker.index)} y1={padT} y2={padT + ih} stroke={t.ink} strokeWidth={1} strokeDasharray="2 3" />
              <SvgText x={x(marker.index) + (marker.index > n * 0.7 ? -6 : 6)} y={padT + 10} fontSize={12} fontWeight="600" fill={t.ink} fontFamily={FONT} textAnchor={marker.index > n * 0.7 ? 'end' : 'start'}>
                {marker.label}
              </SvgText>
            </>
          ) : null}
          {series.map((s) => (
            <Path
              key={s.label}
              d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}
              stroke={s.color}
              strokeWidth={2.5}
              fill="none"
              strokeDasharray={s.dashed ? '6 4' : undefined}
              strokeLinejoin="round"
            />
          ))}
          {ends.map(({ s, y: ly }) => (
            <SvgText fontFamily={FONT} key={`h${s.label}`} x={x(s.values.length - 1) - 6} y={ly - 10} fontSize={12} fill={t.bg} stroke={t.bg} strokeWidth={5} strokeLinejoin="round" fontWeight="600" textAnchor="end">
              {s.label}
            </SvgText>
          ))}
          {ends.map(({ s, y: ly }) => (
            <SvgText fontFamily={FONT} key={`e${s.label}`} x={x(s.values.length - 1) - 6} y={ly - 10} fontSize={12} fill={s.color} fontWeight="600" textAnchor="end">
              {s.label}
            </SvgText>
          ))}
          {series.map((s) => (
            <Circle key={`c${s.label}`} cx={x(s.values.length - 1)} cy={y(s.values[s.values.length - 1])} r={3.5} fill={s.color} />
          ))}
          {xLabels.map((l) => (
            <SvgText fontFamily={FONT} key={`x${l.index}`} x={x(l.index)} y={height - 6} fontSize={11} fill={t.mute} textAnchor={l.index === 0 ? 'start' : l.index >= n - 1 ? 'end' : 'middle'}>
              {l.label}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/** Barras empilhadas de duas partes (ex.: capital e juros por ano), com rótulos diretos. */
export function StackedBars({
  rows,
  a,
  b,
  height = 180,
  every = 5,
}: {
  rows: { label: string; a: number; b: number }[];
  a: { label: string; color: string };
  b: { label: string; color: string };
  height?: number;
  every?: number;
}) {
  const t = useTheme();
  const [w, onLayout] = useWidth();
  const max = Math.max(1, ...rows.map((r) => r.a + r.b));
  const padB = 20;
  const ih = height - padB;
  const bw = rows.length ? w / rows.length : 0;
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 16, marginBottom: 6 }}>
        <Text style={{ color: a.color, fontWeight: '600', fontSize: 13 }}>■ {a.label}</Text>
        <Text style={{ color: b.color, fontWeight: '600', fontSize: 13 }}>■ {b.label}</Text>
      </View>
      <View onLayout={onLayout} style={{ height, width: '100%', overflow: 'hidden' }}>
        {w > 0 ? (
          <Svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
            {rows.map((r, i) => {
              const ha = (r.a / max) * ih;
              const hb = (r.b / max) * ih;
              const gx = i * bw + bw * 0.15;
              const gw = bw * 0.7;
              return (
                <G key={r.label}>
                  <Rect x={gx} y={ih - ha} width={gw} height={ha} fill={a.color} />
                  <Rect x={gx} y={ih - ha - hb} width={gw} height={hb} fill={b.color} />
                </G>
              );
            })}
            {rows.map((r, i) =>
              i === 0 || (i + 1) % every === 0 ? (
                <SvgText fontFamily={FONT} key={`t${r.label}`} x={i * bw + bw / 2} y={height - 5} fontSize={11} fill={t.mute} textAnchor="middle">
                  {r.label}
                </SvgText>
              ) : null,
            )}
          </Svg>
        ) : null}
      </View>
    </View>
  );
}

export function ChartCaption({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={{ color: t.mute, fontSize: 13, lineHeight: 19, marginTop: 4 }}>{children}</Text>;
}
