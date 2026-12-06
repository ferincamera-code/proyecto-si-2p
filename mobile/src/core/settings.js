// Store settings the administrator can change (HU-08 C1 and C7, HU-12). Pure function.
import { AppError } from './errors.js';

/** Validates and converts the settings form. Only keys present in `changes` are returned. */
export function validateSettings(changes) {
  const out = {};
  if ('lowStockThreshold' in changes) {
    const n = Number(String(changes.lowStockThreshold).trim());
    if (!Number.isInteger(n) || n < 0 || n > 100) throw new AppError('validation', 'Límite de stock bajo: escribe un número entre 0 y 100');
    out.lowStockThreshold = n;
  }
  if ('shippingFee' in changes) {
    const n = Number(String(changes.shippingFee).trim().replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 100) throw new AppError('validation', 'Tarifa de envío: escribe un valor entre $0 y $100');
    out.shippingFee = Math.round(n * 100) / 100;
  }
  for (const key of ['bankName', 'bankAccountType', 'bankAccountNumber', 'bankAccountHolder']) {
    if (key in changes) {
      const text = String(changes[key] ?? '').trim();
      if (!text || text.length > 80) throw new AppError('validation', 'Completa los datos para la transferencia (hasta 80 caracteres cada uno)');
      out[key] = text;
    }
  }
  return out;
}
