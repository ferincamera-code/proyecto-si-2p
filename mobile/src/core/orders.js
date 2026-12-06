// Customer purchases: catalog filters, cart, checkout and the order state machine
// (HU-07, HU-08, HU-09, HU-18). Pure functions.
import { AppError } from './errors.js';

export const MAX_PROOF_BYTES = 5 * 1024 * 1024; // HU-08 C3
export const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
export const MAX_UNITS_PER_LINE = 10;

/** HU-07 C4: label shown to customers instead of the exact stock. */
export function availabilityOf(stock) {
  if (stock <= 0) return 'sold_out';
  if (stock <= 3) return 'last_units';
  return 'available';
}

/** Product-level label: available if any variant is, otherwise last units, otherwise sold out. */
export function productAvailability(product) {
  const states = product.variants.map((v) => v.availability);
  if (states.includes('available')) return 'available';
  if (states.includes('last_units')) return 'last_units';
  return 'sold_out';
}

/**
 * HU-07 C1 and C3: with a size and/or color filter, only products that have at least one variant
 * not sold out matching every chosen filter.
 */
export function filterCatalog(products, { category = '', size = '', color = '', query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    if (category && p.category !== category) return false;
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (!size && !color) return true;
    return p.variants.some(
      (v) => v.availability !== 'sold_out' && (!size || v.size === size) && (!color || v.color.toLowerCase() === color.toLowerCase()),
    );
  });
}

/** Distinct sizes and colors present in the catalog, for the filter chips. */
export function catalogFacets(products) {
  const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ÚNICA'];
  const sizes = [...new Set(products.flatMap((p) => p.variants.map((v) => v.size)))].sort(
    (a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99) || a.localeCompare(b),
  );
  const colors = [...new Set(products.flatMap((p) => p.variants.map((v) => v.color)))].sort((a, b) => a.localeCompare(b, 'es'));
  const categories = [...new Set(products.map((p) => p.category))];
  return { sizes, colors, categories };
}

// ---------- Cart (HU-08 C6: kept on the same phone) ----------

/** Adds units of a variant; never more than MAX_UNITS_PER_LINE per line. Returns a new cart. */
export function addToCart(cart, line, quantity = 1) {
  const lines = cart.lines.map((l) => ({ ...l }));
  const existing = lines.find((l) => l.variantId === line.variantId);
  if (existing) existing.quantity = Math.min(MAX_UNITS_PER_LINE, existing.quantity + quantity);
  else lines.push({ ...line, quantity: Math.min(MAX_UNITS_PER_LINE, quantity) });
  return { ...cart, lines };
}

export function setCartQuantity(cart, variantId, quantity) {
  const lines = cart.lines
    .map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_UNITS_PER_LINE, quantity) } : l))
    .filter((l) => l.quantity > 0);
  return { ...cart, lines };
}

export function cartCount(cart) {
  return cart.lines.reduce((n, l) => n + l.quantity, 0);
}

/**
 * Refreshes the cart against the current catalog: updates prices and removes lines whose variant
 * no longer exists or is sold out. Returns { cart, removed: [names] }.
 */
export function reconcileCart(cart, catalogProducts) {
  const byVariant = new Map();
  for (const p of catalogProducts) for (const v of p.variants) byVariant.set(v.id, { p, v });
  const removed = [];
  const lines = [];
  for (const line of cart.lines) {
    const hit = byVariant.get(line.variantId);
    if (!hit || hit.v.availability === 'sold_out') {
      removed.push(`${line.productName} ${line.size} / ${line.color}`);
      continue;
    }
    lines.push({ ...line, price: Number(hit.p.price), productName: hit.p.name, size: hit.v.size, color: hit.v.color, availability: hit.v.availability });
  }
  return { cart: { ...cart, lines }, removed };
}

/** HU-08 C1 and C7: subtotal, shipping and total shown to the customer (the server recalculates them). */
export function cartTotals(cart, delivery, shippingFee) {
  const cents = cart.lines.reduce((sum, l) => sum + Math.round(Number(l.price) * 100) * l.quantity, 0);
  const fee = delivery === 'shipping' ? Math.round(Number(shippingFee) * 100) : 0;
  return { subtotal: cents / 100, shipping: fee / 100, total: (cents + fee) / 100 };
}

/** HU-08 C4 and the basic checks before confirming an order. Throws AppError('validation'). */
export function validateCheckout({ lines, delivery, address }) {
  if (!lines || lines.length === 0) throw new AppError('validation', 'Tu carrito está vacío');
  if (delivery !== 'shipping' && delivery !== 'pickup') throw new AppError('validation', 'Elige envío o retiro en tienda');
  if (delivery === 'shipping' && !String(address ?? '').trim()) {
    throw new AppError('validation', 'Ingresa tu dirección de envío', { field: 'address' });
  }
  if (String(address ?? '').trim().length > 200) throw new AppError('validation', 'La dirección admite hasta 200 caracteres');
}

/** HU-08 C3: image or PDF of up to 5 MB. Returns an error message or null. */
export function validateProofFile(file) {
  if (!file) return 'Elige la foto o el PDF del comprobante';
  const okType = PROOF_TYPES.includes(file.type) || (file.type || '').startsWith('image/');
  if (!okType || file.size > MAX_PROOF_BYTES || file.size === 0) return 'Sube una imagen o PDF de hasta 5 MB';
  return null;
}

// ---------- Order states (HU-09 C3) ----------

/** Status changes the staff can make from the current state. */
export function nextStatuses(order) {
  switch (order.status) {
    case 'paid':
      return [order.deliveryMethod === 'shipping' ? 'shipped' : 'ready_for_pickup'];
    case 'shipped':
    case 'ready_for_pickup':
      return ['delivered'];
    default:
      return [];
  }
}

export function canCancel(order) {
  return !['delivered', 'cancelled'].includes(order.status);
}

/** HU-16 C3: orders that block deleting the account. */
export function hasOrderInProgress(orders) {
  return orders.some((o) => ['paid', 'shipped', 'ready_for_pickup'].includes(o.status));
}

/** HU-08 C5: pending orders past their due time. */
export function isOverdue(order, now = new Date()) {
  return order.status === 'pending_payment' && new Date(order.paymentDueAt).getTime() < new Date(now).getTime();
}

export function orderNumber(id) {
  return '#' + String(id).padStart(4, '0');
}
