// Stock rules: movements (HU-05) and low-stock alerts (HU-12). Pure functions.
import { AppError } from './errors.js';
import { validateReason } from './validate.js';

/**
 * Computes the result of an entry or an adjustment.
 * entry: adds `value` units; adjustment: sets the stock to `value` (physical count).
 * @returns {{quantity:number, stockAfter:number, reason:string}}
 */
export function computeMovement({ type, currentStock, value, reason }) {
  const reasonError = validateReason(reason);
  if (reasonError) throw new AppError('validation', reasonError, { field: 'reason' });
  const text = String(value ?? '').trim();
  const n = Number(text);
  if (text === '' || !Number.isInteger(n)) {
    throw new AppError('validation', 'Escribe una cantidad entera', { field: 'value' });
  }
  if (type === 'entry') {
    if (n <= 0) throw new AppError('validation', 'El ingreso debe ser de al menos 1 unidad', { field: 'value' });
    return { quantity: n, stockAfter: currentStock + n, reason: reason.trim() };
  }
  if (type === 'adjustment') {
    if (n < 0) throw new AppError('validation', 'El stock no puede ser negativo', { field: 'value' });
    return { quantity: n - currentStock, stockAfter: n, reason: reason.trim() };
  }
  throw new AppError('validation', 'Tipo de movimiento no válido');
}

/** 'out' (0), 'low' (1..threshold) or 'ok'. */
export function stockStatus(stock, threshold) {
  if (stock <= 0) return 'out';
  if (stock <= threshold) return 'low';
  return 'ok';
}

/** Variant ids sold in the last `days` days. */
export function recentlySoldVariantIds(sales, now = new Date(), days = 30) {
  const since = new Date(now).getTime() - days * 24 * 60 * 60 * 1000;
  const ids = new Set();
  for (const sale of sales) {
    if (new Date(sale.createdAt).getTime() < since) continue;
    for (const item of sale.items) ids.add(item.variantId);
  }
  return ids;
}

/**
 * Low-stock alerts (HU-12).
 * C1: every active variant with stock <= threshold, ordered from lowest to highest stock.
 * C2: sold-out variants sold in the last 30 days come first, marked as sold out.
 * @returns {Array<{productId, productName, variantId, size, color, stock, soldOut, soldRecently}>}
 */
export function lowStockAlerts({ products, sales = [], threshold, now = new Date() }) {
  const sold = recentlySoldVariantIds(sales, now, 30);
  const alerts = [];
  for (const product of products) {
    if (!product.active) continue;
    for (const v of product.variants) {
      if (v.active === false || v.stock > threshold) continue;
      alerts.push({
        productId: product.id,
        productName: product.name,
        variantId: v.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
        soldOut: v.stock <= 0,
        soldRecently: sold.has(v.id),
      });
    }
  }
  const priority = (a) => (a.soldOut && a.soldRecently ? 0 : 1);
  return alerts.sort(
    (a, b) =>
      priority(a) - priority(b) ||
      a.stock - b.stock ||
      a.productName.localeCompare(b.productName, 'es') ||
      a.size.localeCompare(b.size) ||
      a.color.localeCompare(b.color, 'es'),
  );
}

export function totalStock(product) {
  return product.variants.filter((v) => v.active !== false).reduce((sum, v) => sum + v.stock, 0);
}
