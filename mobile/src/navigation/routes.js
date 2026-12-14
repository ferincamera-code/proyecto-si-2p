// Screens, tabs and access rules (HU-01, HU-15 C2). Pure logic, without React, so it can be tested
// with `node --test`. App.js uses resolveRoute() before showing any screen: opening a screen by name
// is not enough to see it, the same as typing an address in the web version.
import { canOpenRoute, homeRouteFor, isCustomer, isStaff } from '../core/roles.js';

// name -> { title, tab, auth: 'public' | 'session' | 'staff' | 'customer', back }
// back: route the ← button opens, or 'history' to return to the previous screen.
export const ROUTES = {
  login: { title: 'Iniciar sesión', auth: 'public', back: 'catalogo' },
  recuperar: { title: 'Recuperar contraseña', auth: 'public', back: 'login' },
  registro: { title: 'Crear cuenta', auth: 'public', back: 'catalogo' },
  catalogo: { title: 'Catálogo', tab: 'catalogo', auth: 'public' }, // H6: the "M" logo goes next to it
  'tienda-prenda': { title: 'Prenda', tab: 'catalogo', auth: 'public', back: 'catalogo' },
  carrito: { title: 'Carrito', tab: 'carrito', auth: 'public' },
  pedido: { title: 'Pedido', tab: 'mis-pedidos', auth: 'customer', back: 'mis-pedidos' },
  'mis-pedidos': { title: 'Mis pedidos', tab: 'mis-pedidos', auth: 'customer' },
  cuenta: { title: 'Mi cuenta', tab: 'cuenta', auth: 'customer' },
  'asistente-clienta': { title: 'Asistente', tab: 'asistente-clienta', auth: 'customer' }, // HU-21
  pedidos: { title: 'Pedidos de la app', tab: 'ventas', auth: 'staff', back: 'ventas' },
  'gestion-pedido': { title: 'Pedido', tab: 'ventas', auth: 'staff', back: 'pedidos' },
  'aceptar-politica': { title: 'Política de privacidad', auth: 'session' },
  'sin-acceso': { title: 'Marielisa App', auth: 'session' },
  inicio: { title: 'Inicio', tab: 'inicio', auth: 'staff' },
  ventas: { title: 'Ventas', tab: 'ventas', auth: 'staff' },
  'nueva-venta': { title: 'Nueva venta', tab: 'ventas', auth: 'staff', back: 'ventas' },
  inventario: { title: 'Inventario', tab: 'inventario', auth: 'staff' },
  prenda: { title: 'Prenda', tab: 'inventario', auth: 'staff', back: 'inventario' },
  'prenda-nueva': { title: 'Nueva prenda', tab: 'inventario', auth: 'staff', back: 'inventario' },
  'prenda-editar': { title: 'Editar prenda', tab: 'inventario', auth: 'staff', back: 'inventario' },
  movimiento: { title: 'Movimiento de stock', tab: 'inventario', auth: 'staff', back: 'inventario' },
  alertas: { title: 'Alertas de stock', tab: 'inicio', auth: 'staff', back: 'inicio' },
  asistente: { title: 'Asistente', tab: 'asistente', auth: 'staff' },
  mas: { title: 'Más', tab: 'mas', auth: 'staff' },
  politica: { title: 'Política de privacidad', auth: 'public', back: 'history' },
  'cambiar-contrasena': { title: 'Cambiar contraseña', auth: 'session', back: 'history' },
};

// [route, label, Ionicons icon]
export const STAFF_TABS = [
  ['inicio', 'Inicio', 'home-outline'],
  ['ventas', 'Ventas', 'cash-outline'],
  ['inventario', 'Inventario', 'grid-outline'],
  ['asistente', 'Asistente', 'sparkles-outline'],
  ['mas', 'Más', 'menu-outline'],
];
export const CUSTOMER_TABS = [
  ['catalogo', 'Catálogo', 'shirt-outline'],
  ['carrito', 'Carrito', 'bag-outline'],
  ['asistente-clienta', 'Asistente', 'sparkles-outline'], // HU-21: only for customers with an account
  ['mis-pedidos', 'Mis pedidos', 'receipt-outline'],
  ['cuenta', 'Cuenta', 'person-outline'],
];
export const VISITOR_TABS = [
  ['catalogo', 'Catálogo', 'shirt-outline'],
  ['carrito', 'Carrito', 'bag-outline'],
  ['login', 'Ingresar', 'log-in-outline'],
];

export function tabsFor(user) {
  if (isStaff(user)) return STAFF_TABS;
  if (isCustomer(user)) return CUSTOMER_TABS;
  return VISITOR_TABS;
}

/** HU-15 C2: staff and customers accept the current policy version before using the app. */
export function needsPrivacy(user, settings) {
  return Boolean(
    (isStaff(user) || isCustomer(user)) && (!user.privacyAcceptedAt || user.privacyVersion !== (settings?.privacyVersion || '1.0')),
  );
}

/** "prenda/3" -> { name: 'prenda', param: '3' } */
export function parsePath(path) {
  if (!path) return null;
  if (typeof path === 'object') return { name: path.name, param: path.param ?? null };
  const [name, param] = String(path).split('/');
  return { name, param: param ?? null };
}

/**
 * Applies the access rules. Returns the route that must be shown:
 * { name, param, toast?, rememberReturn?, inactive? }.
 */
export function resolveRoute(requested, user, settings) {
  const name = requested?.name || '';
  const param = requested?.param ?? null;
  const config = ROUTES[name];

  if (!user) {
    if (!config) return { name: 'catalogo', param: null };
    if (config.auth === 'customer') {
      return { name: 'login', param: null, toast: 'Inicia sesión para continuar', rememberReturn: { name, param } };
    }
    if (config.auth !== 'public') return { name: 'login', param: null };
    return { name, param };
  }

  if (user.active === false) return { name: 'sin-acceso', param: null, inactive: true };
  if (!config || ['login', 'recuperar', 'registro'].includes(name)) return { name: homeRouteFor(user), param: null };
  if (needsPrivacy(user, settings) && name !== 'aceptar-politica') return { name: 'aceptar-politica', param: null };
  if (!isStaff(user) && !isCustomer(user)) {
    return name === 'sin-acceso' || name === 'cambiar-contrasena' ? { name, param } : { name: 'sin-acceso', param: null };
  }
  if (['staff', 'customer'].includes(config.auth) && !canOpenRoute(user, name)) {
    return { name: homeRouteFor(user), param: null, toast: 'No tienes acceso a esa pantalla' }; // HU-01 C1 and C2
  }
  return { name, param };
}

/** The bottom bar is shown on tab screens, except while the policy is pending. */
export function showsTabs(name, user, settings) {
  const config = ROUTES[name];
  if (!config?.tab) return false;
  if (user && needsPrivacy(user, settings)) return false;
  return !user || isStaff(user) || isCustomer(user);
}
