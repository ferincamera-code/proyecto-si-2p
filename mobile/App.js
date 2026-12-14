// Marielisa App (React Native + Expo SDK 54). Starts the data service, applies the access rules by
// profile (HU-01, HU-15) and shows one screen at a time with a header and a bottom tab bar.
// Navigation is a small own router (src/navigation/routes.js) with the same screen names as the web
// version, so the documents, the tests and the walkthroughs keep the same names.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { CONFIG } from './src/config.js';
import { createApi } from './src/services/api.js';
import { network } from './src/services/network.js';
import { sessionStore } from './src/services/storage.js';
import { loadCart, subscribeCart } from './src/services/cartStore.js';
import { cartCount } from './src/core/orders.js';
import { canOpenRoute, homeRouteFor, isCustomer, isStaff } from './src/core/roles.js';
import { ROUTES, parsePath, resolveRoute, showsTabs, tabsFor } from './src/navigation/routes.js';
import { SCREENS } from './src/screens/index.js';
import { Btn, Toast, Txt } from './src/ui/components.js';
import { colors } from './src/ui/theme.js';

const RETURN_KEY = 'return';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const apiRef = useRef(null);
  const [boot, setBoot] = useState({ status: 'loading', message: '' });
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [route, setRoute] = useState(null); // { name, param, key }
  const [header, setHeaderState] = useState({ title: '', back: null });
  const [toastMsg, setToastMsg] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [online, setOnline] = useState(true);
  const [cartItems, setCartItems] = useState(0);
  const history = useRef([]);
  const userRef = useRef(null);
  const settingsRef = useRef(null);
  const routeRef = useRef(null);
  const keyRef = useRef(0);

  const toast = useCallback((text) => setToastMsg({ text, at: Date.now() }), []);

  const show = useCallback((target, { push = true, reset = false } = {}) => {
    const resolved = resolveRoute(target, userRef.current, settingsRef.current);
    if (resolved.rememberReturn) sessionStore.set(RETURN_KEY, resolved.rememberReturn);
    if (resolved.toast) setToastMsg({ text: resolved.toast, at: Date.now() });
    if (reset) history.current = [];
    else if (push && routeRef.current && routeRef.current.name !== resolved.name) {
      history.current = [...history.current.slice(-30), { name: routeRef.current.name, param: routeRef.current.param }];
    }
    const config = ROUTES[resolved.name];
    keyRef.current += 1;
    const next = { name: resolved.name, param: resolved.param, key: keyRef.current };
    routeRef.current = next;
    setHeaderState({ title: config.title, back: config.back && !(resolved.name === 'login' && userRef.current) ? config.back : null });
    setRoute(next);
  }, []);

  const go = useCallback((name, param = null, opts) => show({ name, param: param == null ? null : String(param) }, opts), [show]);

  const goBack = useCallback(() => {
    const previous = history.current.pop();
    if (previous) {
      show(previous, { push: false });
      return true;
    }
    return false;
  }, [show]);

  const refreshUser = useCallback(async () => {
    const api = apiRef.current;
    const current = await api.getCurrentUser();
    userRef.current = current;
    setUser(current);
    let next;
    if (current && isStaff(current)) next = await api.getSettings();
    else {
      // Customers and visitors cannot read the staff settings: the policy version comes from store_info().
      const info = await api.getStoreInfo().catch(() => null);
      next = { ...(settingsRef.current || {}), privacyVersion: info?.privacyVersion || settingsRef.current?.privacyVersion || '1.0' };
    }
    settingsRef.current = next;
    setSettings(next);
    return current;
  }, []);

  const logout = useCallback(async () => {
    await apiRef.current.logout();
    // Drafts, filters and the assistant chat belong to the person who leaves (another may use the phone).
    sessionStore.clear();
    userRef.current = null;
    setUser(null);
    go('login', null, { reset: true });
  }, [go]);

  /** Common error handling: an expired session sends the user back to the login screen. */
  const handleError = useCallback(
    async (error) => {
      if (error?.code === 'auth' && userRef.current) {
        await apiRef.current.logout();
        sessionStore.clear();
        userRef.current = null;
        setUser(null);
        toast('Tu sesión terminó. Vuelve a iniciar sesión');
        go('login', null, { reset: true });
      }
      return error?.message || 'Ocurrió un error. Intenta de nuevo';
    },
    [go, toast],
  );

  const onLogin = useCallback(async () => {
    const current = await refreshUser();
    const back = sessionStore.get(RETURN_KEY);
    sessionStore.remove(RETURN_KEY);
    if (back && isCustomer(current) && canOpenRoute(current, back.name)) go(back.name, back.param, { reset: true });
    else go(homeRouteFor(current), null, { reset: true });
  }, [go, refreshUser]);

  const confirm = useCallback(
    ({ title, message, buttons }) =>
      new Promise((resolve) => {
        setDialog({ title, message, buttons, resolve });
      }),
    [],
  );

  // Start-up
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        apiRef.current = await createApi();
        await apiRef.current.init();
        const current = await refreshUser();
        if (cancelled) return;
        setBoot({ status: 'ready' });
        setCartItems(cartCount(loadCart()));
        go(homeRouteFor(current), null, { reset: true });
      } catch (error) {
        if (!cancelled) setBoot({ status: 'error', message: error?.message || String(error) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [go, refreshUser]);

  useEffect(() => network.subscribe(setOnline), []);
  useEffect(() => subscribeCart(() => setCartItems(cartCount(loadCart()))), []);

  // Android back button: previous screen; on the first screen the system closes the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dialog) {
        closeDialog(null);
        return true;
      }
      return goBack();
    });
    return () => sub.remove();
  });

  function closeDialog(value) {
    dialog?.resolve(value);
    setDialog(null);
  }

  const setHeader = useCallback((next) => setHeaderState((h) => ({ ...h, ...next })), []);

  // Only for the automated walkthrough in a browser (tests-e2e/expo-web): it opens a screen by name,
  // like a link would, to check that the access rules stop it. Never set on a phone.
  if (globalThis.__MARIELISA_E2E__) globalThis.__marielisa = { go, back: goBack, route: () => routeRef.current };

  const onHeaderBack = () => {
    if (header.back === 'history') {
      if (!goBack()) go(homeRouteFor(userRef.current), null, { reset: true });
      return;
    }
    const target = parsePath(header.back);
    // Going "up" also forgets that step of the history.
    const last = history.current[history.current.length - 1];
    if (last && last.name === target.name && String(last.param ?? '') === String(target.param ?? '')) history.current.pop();
    show(target, { push: false });
  };

  const ctx = useMemo(() => {
    if (!route) return null;
    return {
      api: apiRef.current,
      state: { user, settings },
      route: route.name,
      param: route.param,
      online,
      go,
      goBack,
      toast,
      setHeader,
      refreshUser,
      handleError,
      onLogin,
      logout,
      confirm,
      setSettings: (next) => {
        settingsRef.current = next;
        setSettings(next);
      },
      signedOut: () => {
        userRef.current = null;
        setUser(null);
      },
      reload: () => show({ name: route.name, param: route.param }, { push: false }),
    };
  }, [route, user, settings, online, go, goBack, toast, setHeader, refreshUser, handleError, onLogin, logout, confirm, show]);

  if (boot.status !== 'ready' || !route) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        {boot.status === 'error' ? (
          <View style={{ padding: 24 }}>
            <Txt bold style={{ fontSize: 20, marginBottom: 8 }}>No se pudo iniciar la app</Txt>
            <Txt style={{ color: colors.danger, marginBottom: 8 }}>{boot.message}</Txt>
            <Txt muted>Modo: {CONFIG.DEMO ? 'demostración' : 'Supabase'}.</Txt>
          </View>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <View style={styles.brandMark}>
              <Text style={styles.brandLetter}>M</Text>
            </View>
            <Txt muted>Cargando…</Txt>
          </View>
        )}
      </View>
    );
  }

  const Screen = SCREENS[route.name];
  const tabs = showsTabs(route.name, user, settings) ? tabsFor(user) : null;
  const activeTab = ROUTES[route.name]?.tab;
  const showLogin = !user && !['login', 'registro', 'recuperar'].includes(route.name);
  const demo = apiRef.current?.mode === 'demo';
  // H6 of the closed test: on the Catalog, the "M" logo next to the title and the cart on the right.
  const inCatalog = route.name === 'catalogo';
  const showHeaderCart = inCatalog && !isStaff(user);

  return (
    <View style={styles.app}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {header.back ? (
          <Pressable onPress={onHeaderBack} accessibilityRole="button" accessibilityLabel="Volver" hitSlop={10} testID="header-back" style={styles.back}>
            <Ionicons name="arrow-back" size={24} color={colors.ink} />
          </Pressable>
        ) : null}
        {inCatalog ? (
          <View style={styles.logo} accessibilityLabel="Marielisa" testID="header-logo">
            <Text style={styles.logoLetter}>M</Text>
          </View>
        ) : null}
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header" testID="header-title">
          {header.title}
        </Text>
        {showLogin ? (
          <Pressable onPress={() => go('login')} accessibilityRole="link" hitSlop={8} testID="header-login">
            <Text style={styles.headerLink}>Ingresar</Text>
          </Pressable>
        ) : null}
        {demo ? (
          <View style={styles.demoFlag} accessibilityLabel="Modo demostración: datos ficticios guardados en este teléfono">
            <Text style={styles.demoText}>DEMO</Text>
          </View>
        ) : null}
        {showHeaderCart ? (
          <Pressable
            onPress={() => go('carrito', null, { reset: true })}
            accessibilityRole="button"
            accessibilityLabel={cartItems ? `Carrito, ${cartItems} prendas` : 'Carrito'}
            hitSlop={8}
            testID="header-cart"
          >
            <Ionicons name="bag-outline" size={24} color={colors.ink} />
            {cartItems ? (
              <View style={styles.headerCount}>
                <Text style={styles.tabCountText} testID="header-cart-count">{cartItems}</Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
      {!online ? (
        <View style={styles.offline} accessibilityLiveRegion="polite" testID="offline-banner">
          <Text style={styles.offlineText}>Sin conexión. Puedes consultar lo que ya cargó, pero no guardar cambios.</Text>
        </View>
      ) : null}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }}>
          <Screen key={route.key} ctx={ctx} />
        </View>
      </KeyboardAvoidingView>

      {tabs ? (
        <View style={[styles.tabbar, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
          {tabs.map(([name, label, icon]) => {
            const active = name === activeTab;
            return (
              <Pressable
                key={name}
                onPress={() => go(name, null, { reset: true })}
                style={styles.tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={name === 'carrito' && cartItems ? `${label}, ${cartItems} prendas` : label}
                testID={`tab-${name}`}
              >
                <View>
                  <Ionicons name={icon} size={22} color={active ? colors.brand : colors.muted} />
                  {name === 'carrito' && cartItems ? (
                    <View style={styles.tabCount}>
                      <Text style={styles.tabCountText}>{cartItems}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.tabLabel, active && { color: colors.brand, fontWeight: '700' }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={{ height: insets.bottom, backgroundColor: colors.bg }} />
      )}

      <Toast message={toastMsg} bottom={(tabs ? 70 : 16) + insets.bottom} />

      <Modal visible={Boolean(dialog)} transparent animationType="fade" onRequestClose={() => closeDialog(null)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog} accessibilityViewIsModal testID="dialog">
            <Text style={styles.dialogTitle} accessibilityRole="header">
              {dialog?.title}
            </Text>
            <Txt style={{ marginBottom: 12 }}>{dialog?.message}</Txt>
            {(dialog?.buttons || []).map((b) => (
              <Btn key={b.value} title={b.label} variant={b.variant || 'primary'} onPress={() => closeDialog(b.value)} />
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  brandMark: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  brandLetter: { color: '#fff', fontSize: 34, fontWeight: '800' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.line },
  back: { padding: 2 },
  title: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: '700' },
  logo: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: '#fff', fontSize: 16, fontWeight: '800' },
  headerCount: { position: 'absolute', top: -6, right: -10, backgroundColor: colors.brand, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  headerLink: { color: colors.brand, fontWeight: '700', fontSize: 16 },
  demoFlag: { backgroundColor: colors.warnSoft, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  demoText: { color: colors.warn, fontWeight: '800', fontSize: 11 },
  offline: { backgroundColor: colors.warnSoft, padding: 8 },
  offlineText: { color: colors.warn, fontSize: 14, textAlign: 'center' },
  tabbar: { flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  tabLabel: { color: colors.muted, fontSize: 12, marginTop: 2 },
  tabCount: { position: 'absolute', top: -4, right: -12, backgroundColor: colors.brand, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabCountText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.card, borderRadius: 16, padding: 18 },
  dialogTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', marginBottom: 8 },
});
