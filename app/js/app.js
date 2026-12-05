// Entry point: starts the data service, routes with #/ and applies access control by role (HU-01).
import { CONFIG } from './config.js';
import { createApi } from './services/api.js';
import { canOpenRoute, homeRouteFor, isCustomer, isStaff } from './core/roles.js';
import { cartCount } from './core/orders.js';
import { loadCart } from './views/cartStore.js';
import { esc } from './core/format.js';
import { toast } from './views/ui.js';

import * as loginView from './views/login.js';
import * as recoverView from './views/recover.js';
import * as passwordView from './views/password.js';
import * as privacyView from './views/privacy.js';
import * as homeView from './views/home.js';
import * as salesView from './views/sales.js';
import * as newSaleView from './views/newSale.js';
import * as inventoryView from './views/inventory.js';
import * as productView from './views/product.js';
import * as productFormView from './views/productForm.js';
import * as movementView from './views/movement.js';
import * as alertsView from './views/alerts.js';
import * as assistantView from './views/assistant.js';
import * as moreView from './views/more.js';
import * as noAccessView from './views/noAccess.js';
import * as registerView from './views/register.js';
import * as shopView from './views/shop.js';
import * as shopProductView from './views/shopProduct.js';
import * as cartView from './views/cart.js';
import * as orderView from './views/order.js';
import * as myOrdersView from './views/myOrders.js';
import * as accountView from './views/account.js';
import * as ordersView from './views/orders.js';
import * as orderDetailView from './views/orderDetail.js';

// name -> { view, title, tab, auth: 'public' | 'session' | 'staff' | 'customer' }
const ROUTES = {
  login: { view: loginView, title: 'Iniciar sesión', auth: 'public', back: '#/catalogo' },
  recuperar: { view: recoverView, title: 'Recuperar contraseña', auth: 'public' },
  registro: { view: registerView, title: 'Crear cuenta', auth: 'public' },
  catalogo: { view: shopView, title: 'Marielisa · Catálogo', tab: 'catalogo', auth: 'public' },
  'tienda-prenda': { view: shopProductView, title: 'Prenda', tab: 'catalogo', auth: 'public', back: '#/catalogo' },
  carrito: { view: cartView, title: 'Carrito', tab: 'carrito', auth: 'public' },
  pedido: { view: orderView, title: 'Pedido', tab: 'mis-pedidos', auth: 'customer', back: '#/mis-pedidos' },
  'mis-pedidos': { view: myOrdersView, title: 'Mis pedidos', tab: 'mis-pedidos', auth: 'customer' },
  cuenta: { view: accountView, title: 'Mi cuenta', tab: 'cuenta', auth: 'customer' },
  pedidos: { view: ordersView, title: 'Pedidos de la app', tab: 'ventas', auth: 'staff', back: '#/ventas' },
  'gestion-pedido': { view: orderDetailView, title: 'Pedido', tab: 'ventas', auth: 'staff', back: '#/pedidos' },
  'nueva-contrasena': { view: passwordView, title: 'Nueva contraseña', auth: 'session' },
  'aceptar-politica': { view: privacyView, title: 'Política de privacidad', auth: 'session' },
  'sin-acceso': { view: noAccessView, title: 'Marielisa App', auth: 'session' },
  inicio: { view: homeView, title: 'Inicio', tab: 'inicio', auth: 'staff' },
  ventas: { view: salesView, title: 'Ventas', tab: 'ventas', auth: 'staff' },
  'nueva-venta': { view: newSaleView, title: 'Nueva venta', tab: 'ventas', auth: 'staff', back: '#/ventas' },
  inventario: { view: inventoryView, title: 'Inventario', tab: 'inventario', auth: 'staff' },
  prenda: { view: productView, title: 'Prenda', tab: 'inventario', auth: 'staff', back: '#/inventario' },
  'prenda-nueva': { view: productFormView, title: 'Nueva prenda', tab: 'inventario', auth: 'staff', back: '#/inventario' },
  'prenda-editar': { view: productFormView, title: 'Editar prenda', tab: 'inventario', auth: 'staff' },
  movimiento: { view: movementView, title: 'Movimiento de stock', tab: 'inventario', auth: 'staff' },
  alertas: { view: alertsView, title: 'Alertas de stock', tab: 'inicio', auth: 'staff', back: '#/inicio' },
  asistente: { view: assistantView, title: 'Asistente', tab: 'asistente', auth: 'staff' },
  mas: { view: moreView, title: 'Más', tab: 'mas', auth: 'staff' },
  politica: { view: privacyView, title: 'Política de privacidad', tab: 'mas', auth: 'staff', back: '#/mas' },
  'cambiar-contrasena': { view: passwordView, title: 'Cambiar contraseña', tab: 'mas', auth: 'session' },
};

const STAFF_TABS = [
  ['inicio', 'Inicio', '⌂'],
  ['ventas', 'Ventas', '＄'],
  ['inventario', 'Inventario', '▦'],
  ['asistente', 'Asistente', '✦'],
  ['mas', 'Más', '☰'],
];
const CUSTOMER_TABS = [
  ['catalogo', 'Catálogo', '✿'],
  ['carrito', 'Carrito', '◫'],
  ['mis-pedidos', 'Mis pedidos', '≡'],
  ['cuenta', 'Cuenta', '☺'],
];
const VISITOR_TABS = [
  ['catalogo', 'Catálogo', '✿'],
  ['carrito', 'Carrito', '◫'],
  ['login', 'Ingresar', '→'],
];
const RETURN_KEY = 'marielisa-return';

const state = { user: null, settings: null };
let api;
let shell;

export function go(name, param) {
  const hash = `#/${name}${param != null ? '/' + encodeURIComponent(param) : ''}`;
  if (location.hash === hash) route();
  else location.hash = hash;
}

function parseHash() {
  const hash = location.hash || '';
  if (!hash.startsWith('#/')) return { name: '', param: null };
  const [name, param] = hash.slice(2).split('/');
  return { name: decodeURIComponent(name || ''), param: param != null ? decodeURIComponent(param) : null };
}

function needsPrivacy(user) {
  return (isStaff(user) || isCustomer(user)) && (!user.privacyAcceptedAt || user.privacyVersion !== state.settings?.privacyVersion);
}

function tabsFor(user) {
  if (isStaff(user)) return STAFF_TABS;
  if (isCustomer(user)) return CUSTOMER_TABS;
  return VISITOR_TABS;
}

function drawTabs(active) {
  const tabs = tabsFor(state.user);
  const count = cartCount(loadCart());
  shell.tabbar.style.gridTemplateColumns = `repeat(${tabs.length}, 1fr)`;
  shell.tabbar.innerHTML = tabs
    .map(
      ([name, label, ico]) => `<a href="#/${name}" data-tab="${name}" ${name === active ? 'aria-current="page"' : ''}>
        <span class="ico" aria-hidden="true">${ico}</span>${label}${name === 'carrito' && count ? ` <span class="tab-count" aria-label="${count} prendas">${count}</span>` : ''}</a>`,
    )
    .join('');
}

function buildShell() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <header class="topbar"><a class="back" hidden aria-label="Volver">←</a><h1></h1><span class="right-slot"></span></header>
    <div class="offline-banner" hidden role="status">Sin conexión. Puedes consultar lo que ya cargó, pero no guardar cambios.</div>
    <main id="main" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Navegación principal" hidden></nav>`;
  shell = {
    back: app.querySelector('.back'),
    title: app.querySelector('.topbar h1'),
    right: app.querySelector('.right-slot'),
    main: app.querySelector('main'),
    tabbar: app.querySelector('.tabbar'),
    offline: app.querySelector('.offline-banner'),
  };
  const updateOnline = () => (shell.offline.hidden = navigator.onLine !== false);
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  updateOnline();
  window.addEventListener('cart-changed', () => {
    if (!shell.tabbar.hidden) drawTabs(shell.tabbar.querySelector('[aria-current]')?.dataset.tab);
  });
}

function setHeader({ title, back = null }) {
  shell.title.textContent = title;
  document.title = `${title} · Marielisa App`;
  shell.back.hidden = !back;
  if (back) shell.back.href = back;
  const login = !state.user && !['login', 'registro', 'recuperar'].includes(parseHash().name) ? '<a class="login-link" href="#/login">Ingresar</a>' : '';
  shell.right.innerHTML = login + (api.mode === 'demo' ? ' <span class="demo-flag" title="Datos ficticios guardados en este navegador">DEMO</span>' : '');
}

async function refreshUser() {
  state.user = await api.getCurrentUser();
  if (state.user && isStaff(state.user)) state.settings = await api.getSettings();
  else {
    // Customers and visitors cannot read the staff settings: the policy version comes from store_info().
    const info = await api.getStoreInfo().catch(() => null);
    state.settings = { ...(state.settings || {}), privacyVersion: info?.privacyVersion || state.settings?.privacyVersion || '1.0' };
  }
  return state.user;
}

/** Common error handling: an expired session sends the user back to the login screen. */
async function handleError(error) {
  if (error?.code === 'auth') {
    await api.logout();
    state.user = null;
    toast('Tu sesión terminó. Vuelve a iniciar sesión');
    go('login');
  }
  return error?.message || 'Ocurrió un error. Intenta de nuevo';
}

async function route() {
  let { name, param } = parseHash();
  if (api.isRecoveryPending?.()) name = 'nueva-contrasena';
  const user = state.user;

  if (!user) {
    if (!ROUTES[name]) return go('catalogo');
    if (ROUTES[name].auth === 'customer') {
      rememberReturn(name, param);
      toast('Inicia sesión para continuar');
      return go('login');
    }
    if (ROUTES[name].auth !== 'public') return go('login');
  } else {
    if (user.active === false) return renderInactive();
    if (!ROUTES[name] || name === 'login' || name === 'recuperar' || name === 'registro') return go(homeRouteFor(user));
    if (needsPrivacy(user) && name !== 'aceptar-politica' && name !== 'nueva-contrasena') {
      return go('aceptar-politica'); // HU-15 C2
    }
    if (!isStaff(user) && !isCustomer(user)) {
      if (name !== 'sin-acceso' && name !== 'nueva-contrasena') return go('sin-acceso');
    } else if (['staff', 'customer'].includes(ROUTES[name].auth) && !canOpenRoute(user, name)) {
      toast('No tienes acceso a esa pantalla');
      return go(homeRouteFor(user)); // HU-01 C1 and C2
    }
  }

  const config = ROUTES[name];
  const showTabs = Boolean(config.tab && !(user && needsPrivacy(user)) && (!user || isStaff(user) || isCustomer(user)));
  shell.tabbar.hidden = !showTabs;
  shell.main.classList.toggle('no-tabs', !showTabs);
  if (showTabs) drawTabs(config.tab);
  setHeader({ title: config.title, back: config.back && !(name === 'login' && user) ? config.back : null });

  // Each screen draws into its own container, so a slow screen never overwrites the next one.
  const container = document.createElement('div');
  shell.main.replaceChildren(container);
  window.scrollTo(0, 0);
  const ctx = {
    api,
    state,
    param,
    route: name,
    el: container,
    go,
    toast,
    setHeader,
    refreshUser,
    handleError,
    isCurrent: () => container.isConnected,
    onLogin: async () => {
      await refreshUser();
      const back = takeReturn();
      if (back && isCustomer(state.user) && canOpenRoute(state.user, back.name)) go(back.name, back.param);
      else go(homeRouteFor(state.user));
    },
    logout: async () => {
      await api.logout();
      state.user = null;
      go('login');
    },
  };
  try {
    await config.view.render(ctx);
  } catch (error) {
    const message = await handleError(error);
    if (container.isConnected) container.innerHTML = `<div class="alert error" role="alert">${esc(message)}</div>`;
  }
}

function rememberReturn(name, param) {
  try {
    sessionStorage.setItem(RETURN_KEY, JSON.stringify({ name, param }));
  } catch {
    /* ignore */
  }
}

function takeReturn() {
  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    if (!raw) return null;
    return raw.startsWith('{') ? JSON.parse(raw) : { name: raw, param: null };
  } catch {
    return null;
  }
}

function renderInactive() {
  shell.tabbar.hidden = true;
  setHeader({ title: 'Cuenta desactivada' });
  shell.main.innerHTML = `
    <div class="alert error" role="alert">Tu cuenta está desactivada. Consulta con la administradora.</div>
    <button class="btn secondary" type="button" id="out">Cerrar sesión</button>`;
  shell.main.querySelector('#out').onclick = async () => {
    await api.logout();
    state.user = null;
    go('login');
  };
}

async function start() {
  window.__marielisaStarted = true;
  try {
    api = await createApi();
    await api.init();
    buildShell();
    await refreshUser();
  } catch (error) {
    document.getElementById('app').innerHTML = `
      <div style="padding:24px"><h1 style="font-size:1.2rem">No se pudo iniciar la app</h1>
      <div class="alert error" role="alert">${esc(error.message || error)}</div>
      <p class="muted">Modo: ${CONFIG.DEMO ? 'demostración' : 'Supabase'}.</p>
      <button class="btn" type="button" id="reload">Reintentar</button></div>`;
    document.getElementById('reload').addEventListener('click', () => location.reload());
    return;
  }
  api.onPasswordRecovery?.(() => go('nueva-contrasena'));
  window.addEventListener('hashchange', route);
  route();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

start();
