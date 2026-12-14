// Who can do what (mapa-pantallas.md, section 3). The database enforces the same rules with RLS;
// this module only decides what the interface shows.

export const STAFF_ROLES = ['admin', 'seller', 'inventory'];

const PERMISSIONS = {
  'sales.view': ['admin', 'seller', 'inventory'],
  'sales.create': ['admin', 'seller'],
  'sales.viewCustomer': ['admin', 'seller'], // HU-15 C3: not the inventory clerk
  'inventory.view': ['admin', 'seller', 'inventory'],
  'inventory.edit': ['admin', 'inventory'],
  'alerts.view': ['admin', 'inventory'], // HU-12
  'assistant.use': ['admin', 'seller', 'inventory'], // HU-14 C5
  'settings.edit': ['admin'],
  'orders.manage': ['admin', 'seller'], // HU-09: orders hold customer data, so not the inventory clerk
};

// Route name -> permission needed. Routes not listed only need a staff session.
const ROUTE_PERMISSIONS = {
  ventas: 'sales.view',
  'nueva-venta': 'sales.create',
  inventario: 'inventory.view',
  prenda: 'inventory.view',
  'prenda-editar': 'inventory.edit',
  'prenda-nueva': 'inventory.edit',
  movimiento: 'inventory.edit',
  alertas: 'alerts.view',
  asistente: 'assistant.use',
  pedidos: 'orders.manage',
  'gestion-pedido': 'orders.manage',
};

// Screens of the customer side (HU-07, HU-08, HU-16, HU-18, HU-21).
export const PUBLIC_SHOP_ROUTES = ['catalogo', 'tienda-prenda', 'carrito'];
export const CUSTOMER_ROUTES = ['pedido', 'mis-pedidos', 'cuenta', 'asistente-clienta'];

export function isCustomer(user) {
  return Boolean(user && user.active !== false && user.role === 'customer');
}

export function isStaff(user) {
  return Boolean(user && user.active !== false && STAFF_ROLES.includes(user.role));
}

export function can(user, permission) {
  if (!isStaff(user)) return false;
  return (PERMISSIONS[permission] || []).includes(user.role);
}

/** True when the user may open the route (HU-01 C1 and C2: typing the address is not enough). */
export function canOpenRoute(user, routeName) {
  if (PUBLIC_SHOP_ROUTES.includes(routeName)) return true;
  if (CUSTOMER_ROUTES.includes(routeName)) return isCustomer(user);
  if (!isStaff(user)) return false;
  const permission = ROUTE_PERMISSIONS[routeName];
  return permission ? can(user, permission) : true;
}

/** First screen after login (HU-01 C1: the seller lands on "Registrar venta"). */
export function homeRouteFor(user) {
  if (!user) return 'catalogo';
  if (isCustomer(user)) return 'catalogo'; // HU-01 C2
  if (!isStaff(user)) return 'sin-acceso';
  return user.role === 'seller' ? 'nueva-venta' : 'inicio';
}
