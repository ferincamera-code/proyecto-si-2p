// Form validations (HU-04, HU-05, HU-06, HU-15). Each function returns an error message or null.
import { CATEGORIES, CHANNELS } from './catalog.js';

export const MAX_NAME_LENGTH = 80;
export const MAX_REASON_LENGTH = 120;

export function validatePrice(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  const n = Number(text);
  if (text === '' || !Number.isFinite(n) || n <= 0) return 'Ingresa un precio mayor a $0';
  if (n > 99999) return 'El precio es demasiado alto';
  return null;
}

export function parsePrice(value) {
  return Math.round(Number(String(value).trim().replace(',', '.')) * 100) / 100;
}

/** Optional Ecuadorian cell phone: empty, or 10 digits starting with 09. */
export function validatePhone(value) {
  const text = String(value ?? '').trim();
  if (text === '') return null;
  return /^09\d{8}$/.test(text) ? null : 'Celular no válido (10 dígitos, empieza con 09)';
}

export function validateReason(value) {
  const text = String(value ?? '').trim();
  if (text === '') return 'Indica un motivo';
  if (text.length > MAX_REASON_LENGTH) return `El motivo admite hasta ${MAX_REASON_LENGTH} caracteres`;
  return null;
}

export function validateChannel(value) {
  return CHANNELS.includes(value) ? null : 'Elige el canal de venta';
}

/** "m " -> "M", "única" -> "ÚNICA" */
export function normalizeSize(value) {
  return String(value ?? '').trim().toUpperCase().slice(0, 10);
}

/** "  negro " -> "Negro" */
export function normalizeColor(value) {
  const text = String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, 30);
  return text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : '';
}

export function variantKey(size, color) {
  return `${normalizeSize(size)}|${normalizeColor(color).toLowerCase()}`;
}

/**
 * Validates a product before saving (HU-04).
 * @param {object} input { name, category, price, newVariants: [{size,color}] }
 * @param {Array} existingVariants variants already saved for this product
 * @returns {object} errors by field; empty object when valid
 */
export function validateProduct(input, existingVariants = []) {
  const errors = {};
  const name = String(input.name ?? '').trim();
  if (!name) errors.name = 'Escribe el nombre de la prenda';
  else if (name.length > MAX_NAME_LENGTH) errors.name = `El nombre admite hasta ${MAX_NAME_LENGTH} caracteres`;
  if (!CATEGORIES.includes(input.category)) errors.category = 'Elige una categoría';
  const priceError = validatePrice(input.price);
  if (priceError) errors.price = priceError;

  const seen = new Set(existingVariants.map((v) => variantKey(v.size, v.color)));
  for (const v of input.newVariants || []) {
    const size = normalizeSize(v.size);
    const color = normalizeColor(v.color);
    if (!size || !color) {
      errors.variants = 'Cada variante necesita talla y color';
      break;
    }
    const key = variantKey(size, color);
    if (seen.has(key)) {
      errors.variants = `La variante ${size} / ${color} ya existe`;
      break;
    }
    seen.add(key);
  }
  if (!errors.variants && existingVariants.length === 0 && (input.newVariants || []).length === 0) {
    errors.variants = 'Agrega al menos una talla y un color';
  }
  return errors;
}

/** Builds every size × color combination (HU-04 C1: 3 sizes × 2 colors = 6 variants). */
export function combineVariants(sizes, colors) {
  const out = [];
  for (const color of colors) {
    for (const size of sizes) out.push({ size: normalizeSize(size), color: normalizeColor(color) });
  }
  return out;
}

/** Ecuadorian cédula: 10 digits, province 01–24 or 30, third digit < 6, modulo-10 check digit. */
export function isValidCedula(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{10}$/.test(text)) return false;
  const province = Number(text.slice(0, 2));
  if (!((province >= 1 && province <= 24) || province === 30) || Number(text[2]) >= 6) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(text[i]) * (i % 2 === 0 ? 2 : 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  return (10 - (sum % 10)) % 10 === Number(text[9]);
}

/** HU-02 C2 and C3: optional, but if written it must be valid. */
export function validateCedula(value) {
  const text = String(value ?? '').trim();
  if (text === '') return null;
  return isValidCedula(text) ? null : 'Cédula no válida';
}

export function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value ?? '').trim()) ? null : 'Escribe un correo válido';
}

/** HU-02: required cell phone. */
export function validateRequiredPhone(value) {
  const text = String(value ?? '').trim();
  return /^09\d{8}$/.test(text) ? null : 'Celular no válido (10 dígitos, empieza con 09)';
}

/**
 * HU-02: registration form. Returns errors by field (empty object when valid).
 */
export function validateRegistration({ fullName, email, phone, cedula, password, acceptedPrivacy }) {
  const errors = {};
  const name = String(fullName ?? '').trim();
  if (!name) errors.fullName = 'Escribe tu nombre';
  else if (name.length > 80) errors.fullName = 'El nombre admite hasta 80 caracteres';
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  const phoneError = validateRequiredPhone(phone);
  if (phoneError) errors.phone = phoneError;
  const cedulaError = validateCedula(cedula);
  if (cedulaError) errors.cedula = cedulaError;
  if (String(password ?? '').length < 8) errors.password = 'La contraseña debe tener al menos 8 caracteres';
  if (!acceptedPrivacy) errors.privacy = 'Acepta la política de privacidad';
  return errors;
}
