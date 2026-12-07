// Small interface pieces shared by the screens (the equivalent of styles.css and ui.js of the web version).
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, font, radius, space } from './theme.js';
import { photoFallback, photoSource } from './photos.js';

export function Txt({ style, muted, small, bold, center, children, ...rest }) {
  return (
    <Text
      style={[
        styles.txt,
        muted && { color: colors.muted },
        small && { fontSize: font.small },
        bold && { fontWeight: '700' },
        center && { textAlign: 'center' },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export function H2({ children, style }) {
  return (
    <Text style={[styles.h2, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function SectionTitle({ children }) {
  return <Text style={styles.section}>{children}</Text>;
}

/** Scrollable content of a screen, with an optional fixed action at the bottom (the "sticky" button). */
export function Page({ children, footer, scroll = true, testID }) {
  return (
    <View style={styles.page} testID={testID}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.pageContent, { flex: 1 }]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const BTN = {
  primary: { bg: colors.brand, fg: '#fff', border: colors.brand },
  secondary: { bg: colors.card, fg: colors.brand, border: colors.brand },
  ghost: { bg: 'transparent', fg: colors.brand, border: 'transparent' },
  danger: { bg: colors.danger, fg: '#fff', border: colors.danger },
};

export function Btn({ title, onPress, variant = 'primary', small, disabled, busy, testID, accessibilityLabel, style }) {
  const look = BTN[variant] || BTN.primary;
  const off = disabled || busy;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: Boolean(off), busy: Boolean(busy) }}
      testID={testID}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: look.bg, borderColor: look.border, opacity: off ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.btnText, small && { fontSize: 14 }, { color: look.fg }]}>{title}</Text>
    </Pressable>
  );
}

export function LinkText({ title, onPress, testID, center = true }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" testID={testID} style={styles.link} hitSlop={6}>
      <Text style={[styles.linkText, center && { textAlign: 'center' }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, disabled, onPress, testID, accessibilityLabel }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
      testID={testID}
      style={[styles.chip, selected && styles.chipOn, disabled && styles.chipOff]}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }, disabled && { color: colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

/** Row of chips. `scroll` keeps them in one line that slides sideways (long lists such as colors). */
export function Chips({ children, label, scroll }) {
  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsLine} accessibilityLabel={label}>
        {children}
      </ScrollView>
    );
  }
  return (
    <View style={styles.chips} accessibilityLabel={label}>
      {children}
    </View>
  );
}

export function Field({ label, error, hint, multiline, style, inputRef, ...input }) {
  return (
    <View style={[styles.field, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        ref={inputRef}
        style={[styles.input, multiline && { minHeight: 70, textAlignVertical: 'top' }, error && { borderColor: colors.danger }]}
        placeholderTextColor="#9a8f95"
        accessibilityLabel={input.accessibilityLabel || label}
        multiline={multiline}
        {...input}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {hint && !error ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const ALERT = {
  error: [colors.dangerSoft, colors.danger],
  ok: [colors.okSoft, colors.ok],
  info: [colors.infoSoft, colors.info],
  warn: [colors.warnSoft, colors.warn],
};

export function AlertBox({ kind = 'info', children, actionLabel, onAction, testID }) {
  const [bg, fg] = ALERT[kind] || ALERT.info;
  return (
    <View
      style={[styles.alert, { backgroundColor: bg }]}
      accessibilityRole={kind === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <Text style={[styles.alertText, { color: fg }]}>{children}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.alertAction, { color: fg }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  return <AlertBox kind="error" actionLabel={onRetry ? 'Reintentar' : undefined} onAction={onRetry}>{message}</AlertBox>;
}

const BADGE = {
  ok: [colors.okSoft, colors.ok],
  warn: [colors.warnSoft, colors.warn],
  danger: [colors.dangerSoft, colors.danger],
  ai: [colors.aiSoft, colors.ai],
  rules: ['#eceff1', '#455a64'],
  plain: [colors.brandSoft, colors.brandDark],
};

export function Badge({ kind = 'plain', children }) {
  const [bg, fg] = BADGE[kind] || BADGE.plain;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{children}</Text>
    </View>
  );
}

export function Card({ children, style, testID }) {
  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

export function Row({ children, style, gap = 8 }) {
  return <View style={[styles.row, { gap }, style]}>{children}</View>;
}

/** Line of a list; pressable when onPress is given (with a › mark). */
export function ListItem({ children, onPress, testID, accessibilityLabel, chevron = true }) {
  const content = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {onPress && chevron ? <Text style={styles.chevron}>›</Text> : null}
    </>
  );
  if (!onPress) return <View style={styles.item} testID={testID}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.brandSoft }]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

export function List({ children }) {
  return <View style={styles.list}>{children}</View>;
}

export function Empty({ text, actionLabel, onAction }) {
  return (
    <View style={styles.empty}>
      <Text style={[styles.txt, { color: colors.muted, textAlign: 'center' }]}>{text}</Text>
      {actionLabel ? <Btn title={actionLabel} onPress={onAction} style={{ marginTop: 12 }} /> : null}
    </View>
  );
}

export function Loading({ rows = 3 }) {
  return (
    <View accessibilityLabel="Cargando" accessibilityState={{ busy: true }}>
      <ActivityIndicator color={colors.brand} style={{ marginVertical: 10 }} />
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.skeleton} />
      ))}
    </View>
  );
}

export function Check({ checked, onChange, children, testID }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: Boolean(checked) }}
      testID={testID}
      style={styles.check}
    >
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Text style={styles.boxMark}>✓</Text> : null}</View>
      <Text style={[styles.txt, { flex: 1 }]}>{children}</Text>
    </Pressable>
  );
}

export function Stat({ value, label }) {
  return (
    <View style={[styles.card, { flex: 1, marginBottom: 0 }]}>
      <Text style={styles.statNum}>{value}</Text>
      <Text style={[styles.txt, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

export function TotalRow({ label = 'Total', value }) {
  return (
    <View style={[styles.row, styles.totalRow]}>
      <Text style={styles.total}>{label}</Text>
      <Text style={styles.total}>{value}</Text>
    </View>
  );
}

export function Qty({ value, onMinus, onPlus, plusDisabled, label = '' }) {
  return (
    <View style={styles.qty}>
      <Pressable onPress={onMinus} style={styles.qtyBtn} accessibilityRole="button" accessibilityLabel={`Quitar una unidad${label}`}>
        <Text style={styles.qtyText}>−</Text>
      </Pressable>
      <Text style={[styles.txt, { minWidth: 26, textAlign: 'center', fontWeight: '700' }]}>{value}</Text>
      <Pressable
        onPress={plusDisabled ? undefined : onPlus}
        disabled={plusDisabled}
        style={[styles.qtyBtn, plusDisabled && { opacity: 0.4 }]}
        accessibilityRole="button"
        accessibilityLabel={`Agregar una unidad${label}`}
        accessibilityState={{ disabled: Boolean(plusDisabled) }}
      >
        <Text style={styles.qtyText}>+</Text>
      </Pressable>
    </View>
  );
}

function initials(name) {
  return String(name || '?')
    .split(' ')
    .map((w) => w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g, ''))
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/** Product photo: big (catalog, detail, 3:4) or small thumbnail. Initials if there is no photo. */
export function Photo({ url, name, big, style }) {
  const [tries, setTries] = useState(0); // 0 = bundled or stored photo, 1 = web copy, 2 = initials
  const source = tries === 0 ? photoSource(url) : tries === 1 ? photoFallback(url) : null;
  const box = big ? styles.photoBig : styles.thumb;
  if (!source) {
    return (
      <View style={[box, styles.photoEmpty, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={[styles.initials, big && { fontSize: 28 }]}>{initials(name)}</Text>
      </View>
    );
  }
  return (
    <Image
      source={source}
      style={[box, style]}
      resizeMode="cover"
      accessibilityLabel={`Foto de ${name || 'la prenda'}`}
      onError={() => setTries((t) => (t === 0 && photoFallback(url) ? 1 : 2))}
    />
  );
}

/** Message at the bottom that disappears after 3.5 s. */
export function Toast({ message, bottom }) {
  const [visible, setVisible] = useState(Boolean(message?.text));
  const timer = useRef(null);
  useEffect(() => {
    if (!message?.text) return undefined;
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(timer.current);
  }, [message]);
  if (!visible || !message?.text) return null;
  return (
    <View style={[styles.toast, { bottom }]} pointerEvents="none" accessibilityLiveRegion="polite" testID="toast">
      <Text style={styles.toastText}>{message.text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  txt: { color: colors.ink, fontSize: font.body, lineHeight: 22 },
  h2: { color: colors.ink, fontSize: font.title, fontWeight: '700', marginBottom: 6 },
  section: { color: colors.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 18, marginBottom: 8 },
  page: { flex: 1, backgroundColor: colors.bg },
  pageContent: { padding: space, paddingBottom: 28 },
  footer: { paddingHorizontal: space, paddingTop: 10, paddingBottom: 10, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.line },
  btn: { minHeight: 48, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  btnSmall: { minHeight: 38, paddingHorizontal: 12 },
  btnText: { fontSize: 16, fontWeight: '700' },
  link: { paddingVertical: 10 },
  linkText: { color: colors.brand, fontSize: font.body, textDecorationLine: 'underline' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 6 },
  chipsLine: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
  chip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, minHeight: 38, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipOff: { backgroundColor: '#f1edef' },
  chipText: { color: colors.ink, fontSize: 15 },
  field: { marginBottom: 12 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.ink, minHeight: 46 },
  errorText: { color: colors.danger, fontSize: font.small, marginTop: 4 },
  hint: { color: colors.muted, fontSize: font.small, marginTop: 4 },
  alert: { borderRadius: 12, padding: 12, marginVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertText: { flex: 1, fontSize: 15, lineHeight: 21 },
  alertAction: { fontWeight: '700', textDecorationLine: 'underline', fontSize: 15 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  list: { backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 8 },
  chevron: { color: colors.muted, fontSize: 24 },
  empty: { padding: 24, alignItems: 'center' },
  skeleton: { height: 56, borderRadius: 12, backgroundColor: '#efe9ec', marginBottom: 10 },
  check: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  boxOn: { backgroundColor: colors.brand },
  boxMark: { color: '#fff', fontWeight: '700', fontSize: 15, lineHeight: 18 },
  statNum: { color: colors.ink, fontSize: 24, fontWeight: '800' },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 8, paddingTop: 8 },
  total: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  qty: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  qtyText: { color: colors.brand, fontSize: 20, fontWeight: '700' },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.brandSoft },
  photoBig: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius, backgroundColor: colors.brandSoft },
  photoEmpty: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: colors.brand, fontWeight: '800', fontSize: 16 },
  toast: { position: 'absolute', left: 16, right: 16, backgroundColor: '#2b2226', borderRadius: 12, padding: 12, elevation: 6 },
  toastText: { color: '#fff', fontSize: 15, textAlign: 'center' },
});
