// Minimal stand-in for React Native on a web page, ONLY for the automated walkthrough of the screens in
// a browser (tests-e2e/expo-web). It is not used by the app. It also fails loudly on two mistakes that
// crash a real phone: text outside <Text> and images without a size.
import { createContext, createElement, forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';

const InText = createContext(false);
const PX = new Set(['width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'top', 'bottom', 'left', 'right', 'borderRadius', 'fontSize', 'lineHeight', 'gap', 'rowGap', 'columnGap', 'letterSpacing', 'borderWidth', 'borderTopWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderRightWidth']);

export function flatten(style) {
  if (!style) return {};
  if (Array.isArray(style)) return style.reduce((acc, s) => Object.assign(acc, flatten(s)), {});
  return { ...style };
}

function css(style, base = {}) {
  const s = flatten(style);
  const out = { ...base };
  for (const [k, v] of Object.entries(s)) {
    if (v == null) continue;
    if (k === 'marginVertical') { out.marginTop = v; out.marginBottom = v; continue; }
    if (k === 'marginHorizontal') { out.marginLeft = v; out.marginRight = v; continue; }
    if (k === 'paddingVertical') { out.paddingTop = v; out.paddingBottom = v; continue; }
    if (k === 'paddingHorizontal') { out.paddingLeft = v; out.paddingRight = v; continue; }
    if (k === 'flex') { out.flex = v > 0 ? `${v} 1 0%` : v === 0 ? '0 0 auto' : '0 1 auto'; continue; }
    if (k === 'textDecorationLine') { out.textDecoration = v; continue; }
    if (k === 'textAlignVertical' || k === 'elevation' || k === 'resizeMode') continue;
    out[k] = typeof v === 'number' && PX.has(k) ? `${v}px` : v;
  }
  for (const side of ['', 'Top', 'Bottom', 'Left', 'Right']) {
    if (s[`border${side}Width`] != null) out[`border${side}Style`] = 'solid';
  }
  return out;
}

const ROLE = { button: 'button', link: 'link', header: 'heading', checkbox: 'checkbox', tab: 'tab', tablist: 'tablist', alert: 'alert', text: undefined };

function a11y(props) {
  const st = props.accessibilityState || {};
  return {
    'data-testid': props.testID,
    'aria-label': props.accessibilityLabel,
    role: ROLE[props.accessibilityRole],
    'aria-disabled': st.disabled ? 'true' : undefined,
    'aria-pressed': st.selected != null && props.accessibilityRole === 'button' ? String(Boolean(st.selected)) : undefined,
    'aria-selected': st.selected != null && props.accessibilityRole === 'tab' ? String(Boolean(st.selected)) : undefined,
    'aria-checked': st.checked != null ? String(Boolean(st.checked)) : undefined,
    'aria-expanded': st.expanded != null ? String(Boolean(st.expanded)) : undefined,
    'aria-busy': st.busy ? 'true' : undefined,
    'aria-live': props.accessibilityLiveRegion,
  };
}

function checkChildren(children, where) {
  const walk = (c) => {
    if (Array.isArray(c)) return c.forEach(walk);
    if ((typeof c === 'string' && c.trim() !== '') || typeof c === 'number') {
      throw new Error(`Text strings must be rendered within a <Text> component (found "${String(c).slice(0, 40)}" inside ${where})`);
    }
  };
  walk(children);
}

const VIEW_BASE = { display: 'flex', flexDirection: 'column', position: 'relative', boxSizing: 'border-box', flexShrink: 0, minWidth: 0, minHeight: 0, alignItems: 'stretch' };

export const View = forwardRef(function View(props, ref) {
  checkChildren(props.children, 'View');
  return createElement('div', { ref, style: css(props.style, VIEW_BASE), ...a11y(props) }, props.children);
});

export function Text(props) {
  const nested = useContext(InText);
  const el = createElement(
    'span',
    {
      style: css(props.style, { display: nested ? 'inline' : 'block', whiteSpace: 'pre-wrap', boxSizing: 'border-box' }),
      ...a11y(props),
      ...(props.numberOfLines === 1 ? { title: undefined } : {}),
    },
    props.children,
  );
  return createElement(InText.Provider, { value: true }, el);
}

export function Pressable(props) {
  checkChildren(props.children, 'Pressable');
  const style = typeof props.style === 'function' ? props.style({ pressed: false }) : props.style;
  const disabled = props.disabled || props.accessibilityState?.disabled;
  return createElement(
    'div',
    {
      style: css(style, { ...VIEW_BASE, cursor: disabled ? 'default' : 'pointer' }),
      tabIndex: 0,
      ...a11y({ accessibilityRole: 'button', ...props, accessibilityState: { ...(props.accessibilityState || {}), disabled } }),
      onClick: disabled ? undefined : (e) => { e.stopPropagation(); props.onPress?.(e); },
    },
    props.children,
  );
}
export const TouchableOpacity = Pressable;

export const TextInput = forwardRef(function TextInput(props, ref) {
  const tag = props.multiline ? 'textarea' : 'input';
  const inputMode = { 'email-address': 'email', 'number-pad': 'numeric', 'decimal-pad': 'decimal', numeric: 'numeric' }[props.keyboardType];
  return createElement(tag, {
    ref,
    style: css(props.style, { boxSizing: 'border-box', fontFamily: 'inherit' }),
    value: props.value ?? '',
    placeholder: props.placeholder,
    type: props.secureTextEntry ? 'password' : 'text',
    maxLength: props.maxLength,
    inputMode,
    readOnly: props.editable === false,
    onChange: (e) => props.onChangeText?.(e.target.value),
    onBlur: props.onBlur,
    onKeyDown: (e) => {
      if (e.key === 'Enter' && !props.multiline) props.onSubmitEditing?.();
    },
    ...a11y(props),
  });
});

export const ScrollView = forwardRef(function ScrollView(props, ref) {
  const outer = useRef(null);
  useImperativeHandle(ref, () => ({ scrollToEnd: () => outer.current && (outer.current.scrollTop = outer.current.scrollHeight) }));
  useEffect(() => {
    props.onContentSizeChange?.();
  });
  checkChildren(props.children, 'ScrollView');
  const horizontal = Boolean(props.horizontal);
  const outerBase = horizontal ? { ...VIEW_BASE, overflowX: 'auto' } : { ...VIEW_BASE, flex: '1 1 0%', overflowY: 'auto' };
  return createElement(
    'div',
    { ref: outer, style: css(props.style, outerBase), 'data-scroll': '1', ...a11y(props) },
    createElement('div', { style: css(props.contentContainerStyle, { ...VIEW_BASE, flexDirection: horizontal ? 'row' : 'column' }) }, props.children),
  );
});

export function Image(props) {
  const style = flatten(props.style);
  if (style.width == null && style.height == null && style.aspectRatio == null) {
    throw new Error('Image without size: React Native shows nothing without width/height');
  }
  const src = typeof props.source === 'string' ? props.source : props.source?.uri || props.source?.default || props.source;
  const [failed, setFailed] = useState(false);
  return createElement('img', {
    src: failed ? '' : src,
    alt: props.accessibilityLabel || '',
    style: css(style, { display: 'block', objectFit: props.resizeMode === 'contain' ? 'contain' : 'cover', boxSizing: 'border-box' }),
    onError: () => {
      setFailed(true);
      props.onError?.();
    },
  });
}

export function ActivityIndicator(props) {
  return createElement('div', { style: css(props.style, { height: 20 }), 'aria-label': 'Cargando' });
}

export function Modal(props) {
  if (!props.visible) return null;
  return createElement('div', { style: { position: 'fixed', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column' } }, props.children);
}

export const KeyboardAvoidingView = View;
export const SafeAreaView = View;
export const StatusBar = () => null;

export const StyleSheet = { create: (s) => s, flatten, hairlineWidth: 1, absoluteFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } };
export const Platform = { OS: 'web', select: (o) => (o.web !== undefined ? o.web : o.default) };

const backHandlers = new Set();
export const BackHandler = {
  addEventListener: (_event, fn) => {
    backHandlers.add(fn);
    return { remove: () => backHandlers.delete(fn) };
  },
};
window.__hardwareBack = () => [...backHandlers].reverse().some((fn) => fn());

export const AppState = { currentState: 'active', addEventListener: () => ({ remove() {} }) };
window.__opened = [];
export const Linking = { openURL: async (url) => window.__opened.push(url) };
export const Alert = {
  alert: () => {
    throw new Error('Alert.alert is not used by the app: use ctx.confirm');
  },
};
