import { ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { serif, useTheme } from '@/theme';

export function Screen({ kicker, title, children }: { kicker?: string; title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={s.screen}>
        {kicker ? <Text style={[s.kicker, { color: t.mute }]}>{kicker}</Text> : null}
        <Text style={[s.title, { color: t.ink }]} accessibilityRole="header">
          {title}
        </Text>
        <View style={{ gap: 16 }}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style, hero }: { children: ReactNode; style?: ViewStyle; hero?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        s.card,
        hero ? { backgroundColor: t.brandBg, borderColor: t.brandBg } : { backgroundColor: t.bg, borderColor: t.rule },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Label({ children, onBrand }: { children: ReactNode; onBrand?: boolean }) {
  const t = useTheme();
  return <Text style={[s.label, { color: onBrand ? t.onBrand : t.mute, opacity: onBrand ? 0.85 : 1 }]}>{children}</Text>;
}

export function H3({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={[s.h3, { color: t.ink }]}>{children}</Text>;
}

export function Big({ children, onBrand, size = 30 }: { children: ReactNode; onBrand?: boolean; size?: number }) {
  const t = useTheme();
  return <Text style={{ fontFamily: serif, fontSize: size, lineHeight: size * 1.15, color: onBrand ? t.onBrand : t.brand }}>{children}</Text>;
}

export function Body({ children, mute, onBrand }: { children: ReactNode; mute?: boolean; onBrand?: boolean }) {
  const t = useTheme();
  return <Text style={{ fontSize: mute ? 13 : 15, lineHeight: mute ? 19 : 22, color: onBrand ? t.onBrand : mute ? t.mute : t.ink }}>{children}</Text>;
}

export function Bar({ value, over, onBrand }: { value: number; over?: boolean; onBrand?: boolean }) {
  const t = useTheme();
  const w = `${Math.max(0, Math.min(100, value))}%` as const;
  return (
    <View style={[s.bar, { backgroundColor: onBrand ? 'rgba(255,255,255,0.2)' : t.surface }]}>
      <View style={{ width: w, height: '100%', borderRadius: 6, backgroundColor: onBrand ? '#fff' : over ? t.warn : t.brand }} />
    </View>
  );
}

export function Row({ left, right, strong }: { left: ReactNode; right: ReactNode; strong?: boolean }) {
  const t = useTheme();
  return (
    <View style={[s.row, { borderBottomColor: t.rule }]}>
      <Text style={{ color: t.ink, fontSize: strong ? 17 : 15, fontWeight: strong ? '700' : '400', flexShrink: 1 }}>{left}</Text>
      <Text style={{ color: strong ? t.brand : t.ink, fontSize: strong ? 17 : 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{right}</Text>
    </View>
  );
}

/** Campo numérico que aceita vírgula decimal. */
export function NumberField({ label, value, onChange, disabled, suffix }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; suffix?: string }) {
  const t = useTheme();
  const [text, setText] = useState(String(value).replace('.', ','));
  useEffect(() => {
    const parsed = Number.parseFloat(text.replace(',', '.'));
    if (parsed !== value) setText(String(value).replace('.', ','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <View style={{ flex: 1, minWidth: 140 }}>
      <Text style={[s.fieldLabel, { color: t.ink }]}>{label}</Text>
      <View style={[s.input, { borderColor: t.rule, opacity: disabled ? 0.5 : 1 }]}>
        <TextInput
          editable={!disabled}
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          value={text}
          onChangeText={(v) => {
            setText(v);
            const n = Number.parseFloat(v.replace(',', '.'));
            onChange(Number.isFinite(n) ? n : 0);
          }}
          style={{ flex: 1, minWidth: 0, width: '100%', fontSize: 16, color: t.ink, paddingVertical: 10 }}
        />
        {suffix ? <Text style={{ color: t.mute }}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Fields({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{children}</View>;
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: t.brand, false: t.rule }} accessibilityLabel={label} />
      <Text style={{ color: t.ink, flex: 1, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View style={[s.seg, { borderColor: t.brand }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.segItem, on && { backgroundColor: t.brand }]}>
            <Text style={{ color: on ? t.bg : t.brand, fontWeight: '600' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ title, onPress, ghost }: { title: string; onPress: () => void; ghost?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.btn, ghost ? { borderWidth: 1, borderColor: t.brand } : { backgroundColor: t.brand }]}>
      <Text style={{ color: ghost ? t.brand : t.bg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 48, maxWidth: 960, width: '100%', alignSelf: 'center' },
  kicker: { fontSize: 13, marginBottom: 4 },
  title: { fontFamily: serif, fontSize: 32, lineHeight: 36, marginBottom: 20 },
  card: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 8 },
  label: { fontSize: 13 },
  h3: { fontFamily: serif, fontSize: 20, marginBottom: 4 },
  bar: { height: 10, borderRadius: 6, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  fieldLabel: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  seg: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, overflow: 'hidden', alignSelf: 'flex-start' },
  segItem: { paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  btn: { borderRadius: 10, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
