import { ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatNumberInput, formatTyping, parseNumberInput } from '@/lib/input';
import { display, noOutline, useTheme } from '@/theme';

/** `inStack`: ecrã com cabeçalho próprio da navegação, que já trata da margem de cima. */
export function Screen({ kicker, title, children, overlay, inStack }: { kicker?: string; title: string; children: ReactNode; overlay?: ReactNode; inStack?: boolean }) {
  const t = useTheme();
  return (
    <SafeAreaView edges={inStack ? [] : ['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={s.screen}>
        {kicker ? <Text style={[s.kicker, { color: t.mute }]}>{kicker}</Text> : null}
        <Text style={[s.title, { color: t.ink }]} accessibilityRole="header">
          {title}
        </Text>
        <View style={{ gap: 24 }}>{children}</View>
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

export function Card({ children, style, hero }: { children: ReactNode; style?: ViewStyle; hero?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        s.card,
        hero ? { backgroundColor: t.brandBg, borderRadius: 16, padding: 18 } : null,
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
  return <Text style={{ fontFamily: display, fontWeight: '700', fontSize: size, lineHeight: size * 1.15, color: onBrand ? t.onBrand : t.brand }}>{children}</Text>;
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

/** Campo numérico: mostra "250 000" e aceita espaços, pontos de milhares e vírgula decimal. */
export function NumberField({ label, value, onChange, disabled, suffix, hint }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; suffix?: string; hint?: string }) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const show = (v: number) => (v === 0 ? '' : formatNumberInput(v));
  const [text, setText] = useState(show(value));
  useEffect(() => {
    if (!focused) setText(show(value));
  }, [value, focused]);
  return (
    <View style={{ flex: 1, minWidth: 140 }}>
      <Text style={[s.fieldLabel, { color: t.ink }]}>{label}</Text>
      <View style={[s.input, { borderColor: focused ? t.brand : t.rule, opacity: disabled ? 0.5 : 1 }]}>
        <TextInput
          editable={!disabled}
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          inputMode="decimal"
          selectTextOnFocus
          value={text}
          placeholder="0"
          placeholderTextColor={t.mute}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setText(show(value));
          }}
          onChangeText={(v) => {
            const f = formatTyping(v);
            setText(f);
            onChange(parseNumberInput(f));
          }}
          style={[{ flex: 1, minWidth: 0, width: '100%', fontSize: 16, color: t.ink, paddingVertical: 10 }, noOutline]}
        />
        {suffix ? <Text style={{ color: t.mute }}>{suffix}</Text> : null}
      </View>
      {hint ? <Text style={{ color: t.mute, fontSize: 12, marginTop: 4 }}>{hint}</Text> : null}
    </View>
  );
}

/** Secção que abre e fecha. */
export function Disclosure({ title, children, initiallyOpen = false }: { title: string; children: ReactNode; initiallyOpen?: boolean }) {
  const t = useTheme();
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: t.brand, fontWeight: '600', fontSize: 16 }}>{title}</Text>
        <Text style={{ color: t.brand, fontSize: 18 }}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open ? <View style={{ gap: 12 }}>{children}</View> : null}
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

/** Botões de escolha em forma de etiqueta. */
export function Chips<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingHorizontal: 12, paddingVertical: 8, maxWidth: '100%', minHeight: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: on ? t.brand : t.surface }}>
            <Text style={{ color: on ? t.bg : t.ink, fontWeight: '600', fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** `compact`: ocupa a largura toda, para 4 ou 5 opções num telemóvel. */
export function Segmented<T extends string>({ options, value, onChange, compact }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; compact?: boolean }) {
  const t = useTheme();
  return (
    <View style={[s.seg, { backgroundColor: t.surface }, compact && { alignSelf: 'stretch' }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.segItem, compact && { flexGrow: 1, paddingHorizontal: 4, alignItems: 'center' }, on && { backgroundColor: t.brand }]}>
            <Text numberOfLines={1} style={{ color: on ? t.bg : t.mute, fontWeight: '600', ...(compact ? { fontSize: 13 } : null) }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Linha que leva a outro ecrã. Para o que é secundário, em vez de mais um botão grande. */
export function LinkRow({ title, note, onPress, done, value }: { title: string; note?: string; onPress: () => void; done?: boolean; value?: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}${done ? ', feito' : ''}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.rule, opacity: pressed ? 0.6 : 1 })}>
      {done != null ? (
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: done ? t.ink : t.mute, backgroundColor: done ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Text style={{ color: t.bg, fontSize: 13, fontWeight: '700' }}>✓</Text> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: done ? t.mute : t.ink, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        {note && !done ? <Text style={{ color: t.mute, fontSize: 13, lineHeight: 18 }}>{note}</Text> : null}
      </View>
      {value ? <Text style={{ color: t.mute, fontSize: 15 }}>{value}</Text> : null}
      {done ? null : <Text style={{ color: t.mute, fontSize: 20 }}>›</Text>}
    </Pressable>
  );
}

/** Escolha única com a explicação à vista, para quem não conhece os nomes. */
export function RadioList<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string; note: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${o.label}. ${o.note}`} style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: t.rule }}>
            <View style={{ width: 22, height: 22, marginTop: 1, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? t.ink : t.mute }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>{o.label}</Text>
              <Text style={{ color: t.mute, fontSize: 13, lineHeight: 18 }}>{o.note}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** `onSurface`: botão secundário em cima de um cartão cinzento. */
export function Button({ title, onPress, ghost, onSurface }: { title: string; onPress: () => void; ghost?: boolean; onSurface?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.btn, ghost ? { backgroundColor: onSurface ? t.bg : t.surface } : { backgroundColor: t.brand }]}>
      <Text style={{ color: ghost ? t.brand : t.bg, fontWeight: '600', fontSize: 16 }}>{title}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 40, maxWidth: 960, width: '100%', alignSelf: 'center' },
  kicker: { fontSize: 13, marginBottom: 4 },
  title: { fontFamily: display, fontWeight: '700', letterSpacing: -0.6, fontSize: 30, lineHeight: 36, marginBottom: 16 },
  card: { gap: 10, paddingVertical: 8 },
  label: { fontSize: 13 },
  h3: { fontFamily: display, fontWeight: '700', letterSpacing: -0.3, fontSize: 20, lineHeight: 26, marginBottom: 4 },
  bar: { height: 10, borderRadius: 6, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  fieldLabel: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  seg: { flexDirection: 'row', borderRadius: 22, padding: 3, alignSelf: 'flex-start' },
  segItem: { paddingHorizontal: 16, minHeight: 38, borderRadius: 19, justifyContent: 'center' },
  btn: { borderRadius: 26, paddingHorizontal: 20, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
});
