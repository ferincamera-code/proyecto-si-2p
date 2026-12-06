// Sale rules: validation, duplicate detection (HU-06, HU-10) and summaries. Pure functions.
import { AppError } from './errors.js';
import { validateChannel, validatePhone } from './validate.js';
import { dayKey } from './format.js';

/** Merges repeated variants and sorts by variant id: [{variantId, quantity}] */
export function normalizeItems(items) {
  const byVariant = new Map();
  for (const item of items || []) {
    const q = Number(item.quantity);
    if (!Number.isInteger(q) || q <= 0) continue;
    byVariant.set(String(item.variantId), (byVariant.get(String(item.variantId)) || 0) + q);
  }
  return [...byVariant.entries()]
    .map(([id, quantity]) => ({ variantId: /^\d+$/.test(id) ? Number(id) : id, quantity }))
    .sort((a, b) => String(a.variantId).localeCompare(String(b.variantId), 'en', { numeric: true }));
}

export function itemsKey(items) {
  return normalizeItems(items)
    .map((i) => `${i.variantId}x${i.quantity}`)
    .join(',');
}

/**
 * Validates a sale before sending it (HU-06 C4, HU-15 C4).
 * Throws AppError('validation') with the message for the user.
 */
export function validateSale({ channel, items, customerPhone }) {
  const channelError = validateChannel(channel);
  if (channelError) throw new AppError('validation', channelError, { field: 'channel' });
  if (normalizeItems(items).length === 0) {
    throw new AppError('validation', 'Agrega al menos una prenda', { field: 'items' });
  }
  const phoneError = validatePhone(customerPhone);
  if (phoneError) throw new AppError('validation', phoneError, { field: 'customerPhone' });
}

/** Total with the given unit prices: items [{quantity, unitPrice}] */
export function saleTotal(items) {
  const cents = items.reduce((sum, i) => sum + Math.round(Number(i.unitPrice) * 100) * i.quantity, 0);
  return cents / 100;
}

/**
 * HU-10 C1: finds a sale registered in the last `windowMinutes` minutes with the same channel and the
 * same items (and the same phone, when the new sale has one).
 * @returns the most recent matching sale or null
 */
export function findDuplicate(sales, candidate, { windowMinutes = 10, now = new Date() } = {}) {
  const since = new Date(now).getTime() - windowMinutes * 60 * 1000;
  const key = itemsKey(candidate.items);
  const phone = String(candidate.customerPhone ?? '').trim();
  const matches = sales.filter((sale) => {
    if (sale.cancelledAt) return false;
    if (new Date(sale.createdAt).getTime() < since) return false;
    if (sale.channel !== candidate.channel) return false;
    if (itemsKey(sale.items) !== key) return false;
    if (phone && String(sale.customer?.phone ?? '').trim() !== phone) return false;
    return true;
  });
  matches.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return matches[0] || null;
}

/** Start of a period in device time: 'today', 'week' (since Monday) or 'last30'. */
export function periodStart(period, now = new Date()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (period === 'week') {
    const weekday = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - weekday);
  } else if (period === 'last7') {
    d.setDate(d.getDate() - 6);
  } else if (period === 'last30') {
    d.setDate(d.getDate() - 29);
  }
  return d;
}

export function salesSince(sales, from) {
  const t = new Date(from).getTime();
  return sales.filter((s) => new Date(s.createdAt).getTime() >= t);
}

/** Totals by channel: { count, total, units, byChannel: {store:{count,total,units}, ...} } */
export function summarizeSales(sales) {
  const summary = { count: 0, total: 0, units: 0, byChannel: {} };
  for (const sale of sales) {
    if (sale.cancelledAt) continue; // paid order cancelled later: not counted
    const units = sale.items.reduce((n, i) => n + i.quantity, 0);
    summary.count += 1;
    summary.total = Math.round((summary.total + Number(sale.total)) * 100) / 100;
    summary.units += units;
    const ch = (summary.byChannel[sale.channel] ||= { count: 0, total: 0, units: 0 });
    ch.count += 1;
    ch.total = Math.round((ch.total + Number(sale.total)) * 100) / 100;
    ch.units += units;
  }
  return summary;
}

/** Index variantId -> { product, variant } */
export function indexVariants(products) {
  const index = new Map();
  for (const product of products) {
    for (const variant of product.variants) index.set(String(variant.id), { product, variant });
  }
  return index;
}

/**
 * Best sellers by product (or by variant when `byVariant` is true), sorted by units, then revenue,
 * then name. Returns [{name, units, total}].
 */
export function topSellers(sales, products, { byVariant = false, limit = 5 } = {}) {
  const index = indexVariants(products);
  const rows = new Map();
  for (const sale of sales) {
    if (sale.cancelledAt) continue;
    for (const item of sale.items) {
      const hit = index.get(String(item.variantId));
      if (!hit) continue;
      const name = byVariant ? `${hit.product.name} ${hit.variant.size} / ${hit.variant.color}` : hit.product.name;
      const row = rows.get(name) || { name, units: 0, total: 0 };
      row.units += item.quantity;
      row.total = Math.round((row.total + item.quantity * Number(item.unitPrice)) * 100) / 100;
      rows.set(name, row);
    }
  }
  return [...rows.values()]
    .sort((a, b) => b.units - a.units || b.total - a.total || a.name.localeCompare(b.name, 'es'))
    .slice(0, limit);
}

/** Sales of the same local day as `now`. */
export function salesOfDay(sales, now = new Date()) {
  const key = dayKey(now);
  return sales.filter((s) => dayKey(s.createdAt) === key);
}

/** New random id for each attempt to register a sale (HU-10 C2). */
export function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
