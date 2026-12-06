// Formatting helpers. Pure functions, no DOM.

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes any value before inserting it with innerHTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

/** 35 -> "$35,00" (Ecuador uses US dollars and comma as decimal separator). */
export function money(value) {
  const n = Number(value) || 0;
  return '$' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 154 -> "#0154" */
export function saleNumber(id) {
  return '#' + String(id).padStart(4, '0');
}

/** Lowercase, without accents and extra spaces. Used for search and the rules assistant. */
export function normalizeText(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Local calendar day "YYYY-MM-DD" of a date (device time zone). */
export function dayKey(date) {
  const d = new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('es-EC', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}

/** "Vestido Amelie M / Negro" */
export function variantLabel(productName, variant) {
  return `${productName} ${variant.size} / ${variant.color}`;
}
