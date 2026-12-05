// Assistant support (HU-14): builds the pre-computed context sent to Gemini and answers the
// frequent questions by rules when the AI is not available. The context never includes customer data.
import { CATEGORY_LABELS, CHANNEL_LABELS } from './catalog.js';
import { dayKey, money, normalizeText } from './format.js';
import { lowStockAlerts } from './stock.js';
import { periodStart, salesSince, summarizeSales, topSellers } from './sales.js';

export const MAX_CONTEXT_CHARS = 60000; // ~60 KB
export const MAX_QUESTION_CHARS = 500;

const PERIOD_KEYS = { today: 'hoy', week: 'semana', last30: 'ultimos_30_dias' };
const PERIOD_TEXT = { hoy: 'hoy', semana: 'esta semana', ultimos_30_dias: 'en los últimos 30 días' };

function periodSummary(sales, products) {
  const s = summarizeSales(sales);
  const porCanal = {};
  for (const [channel, v] of Object.entries(s.byChannel)) {
    porCanal[CHANNEL_LABELS[channel] || channel] = { ventas: v.count, unidades: v.units, total: v.total };
  }
  return {
    ventas: s.count,
    unidades: s.units,
    total: s.total,
    por_canal: porCanal,
    top_prendas: topSellers(sales, products, { limit: 10 }).map((r) => ({ prenda: r.name, unidades: r.units, total: r.total })),
    top_variantes: topSellers(sales, products, { byVariant: true, limit: 10 }).map((r) => ({
      variante: r.name,
      unidades: r.units,
      total: r.total,
    })),
  };
}

/**
 * Pre-computed context for the assistant. Only products and sales: the `customer` field of the sales
 * is never read (HU-14 C5).
 */
export function buildContext({ products, sales, threshold, now = new Date() }) {
  const active = products.filter((p) => p.active);
  const ventas = {};
  for (const [period, key] of Object.entries(PERIOD_KEYS)) {
    ventas[key] = periodSummary(salesSince(sales, periodStart(period, now)), products);
  }
  const alerts = lowStockAlerts({ products, sales, threshold, now });
  const context = {
    negocio: 'Marielisa Taller de Modas',
    moneda: 'USD',
    fecha_hoy: dayKey(now),
    semana_desde_lunes: dayKey(periodStart('week', now)),
    ultimos_30_dias_desde: dayKey(periodStart('last30', now)),
    limite_stock_bajo: threshold,
    stock: active.map((p) => ({
      prenda: p.name,
      categoria: CATEGORY_LABELS[p.category] || p.category,
      precio: Number(p.price),
      total: p.variants.filter((v) => v.active !== false).reduce((n, v) => n + v.stock, 0),
      variantes: p.variants.filter((v) => v.active !== false).map((v) => ({ talla: v.size, color: v.color, stock: v.stock })),
    })),
    agotadas: alerts.filter((a) => a.soldOut).map((a) => `${a.productName} ${a.size} / ${a.color}`),
    stock_bajo: alerts.filter((a) => !a.soldOut).map((a) => `${a.productName} ${a.size} / ${a.color}: ${a.stock}`),
    ventas,
  };
  return trimContext(context);
}

/** Keeps the context under MAX_CONTEXT_CHARS by shortening the longest lists. */
export function trimContext(context) {
  let json = JSON.stringify(context);
  if (json.length <= MAX_CONTEXT_CHARS) return context;
  const copy = structuredClone(context);
  copy.nota = 'Contexto recortado por tamaño: faltan prendas al final de la lista de stock.';
  while (JSON.stringify(copy).length > MAX_CONTEXT_CHARS && copy.stock.length > 0) {
    copy.stock.splice(Math.ceil(copy.stock.length * 0.8));
  }
  return copy;
}

// ---------- Rules (no AI) ----------

const stem = (word) => word.replace(/s$/, '');

function tokens(text) {
  return normalizeText(text).split(' ').filter(Boolean).map(stem);
}

function tokenMatches(a, b) {
  if (a.length < 3 || b.length < 3) return a === b;
  return a.startsWith(b) || b.startsWith(a);
}

const STOPWORDS = new Set(['de', 'la', 'el', 'en', 'lo', 'lo', 'con', 'del', 'y', 'a', 'que', 'cuanta', 'cuanto', 'quedan', 'queda', 'hay', 'talla', 'color']);

/** Products whose name best matches the question. */
export function matchProducts(question, stock) {
  const q = tokens(question).filter((t) => !STOPWORDS.has(t));
  let best = 0;
  let hits = [];
  for (const item of stock) {
    const nameTokens = tokens(item.prenda).filter((t) => t.length >= 3);
    const score = nameTokens.filter((nt) => q.some((qt) => tokenMatches(qt, nt))).length;
    if (score === 0) continue;
    if (score > best) {
      best = score;
      hits = [item];
    } else if (score === best) hits.push(item);
  }
  return hits;
}

function detectSize(question) {
  const text = normalizeText(question);
  const m = text.match(/\btalla\s+([a-z0-9]+)/) || text.match(/\ben\s+(xxs|xs|s|m|l|xl|xxl|unica)\b/);
  return m ? m[1].toUpperCase() : null;
}

function detectPeriod(text) {
  if (/\bhoy\b/.test(text)) return 'hoy';
  if (/\bmes\b|30 dias|ultimo mes/.test(text)) return 'ultimos_30_dias';
  return 'semana';
}

const NO_INFO =
  'No tengo esa información. Solo conozco el stock y las ventas registradas en la app de Marielisa Taller de Modas.';

function list(items, max = 8) {
  const shown = items.slice(0, max).join('; ');
  return items.length > max ? `${shown}; y ${items.length - max} más` : shown;
}

function answerStock(question, products) {
  const size = detectSize(question);
  const text = normalizeText(question);
  const parts = [];
  for (const product of products) {
    let variants = product.variantes;
    if (size) variants = variants.filter((v) => normalizeText(v.talla) === normalizeText(size));
    const colors = [...new Set(product.variantes.map((v) => v.color))].filter((c) =>
      tokens(c).every((ct) => tokens(text).some((qt) => tokenMatches(qt, ct))),
    );
    if (colors.length) variants = variants.filter((v) => colors.includes(v.color));
    if (variants.length === 0) {
      parts.push(`${product.prenda} no tiene la talla o el color que mencionas.`);
      continue;
    }
    const total = variants.reduce((n, v) => n + v.stock, 0);
    const where = [size ? `en talla ${size}` : '', colors.length ? `en color ${colors.join(' y ')}` : '']
      .filter(Boolean)
      .join(' ');
    const detail = variants.map((v) => (size ? `${v.color} ${v.stock}` : `${v.talla}/${v.color} ${v.stock}`)).join(', ');
    parts.push(
      `Quedan ${total} ${total === 1 ? 'unidad' : 'unidades'} de ${product.prenda}${where ? ' ' + where : ''}` +
        (variants.length > 1 ? `. Detalle: ${detail}.` : '.'),
    );
  }
  return parts.join(' ');
}

/**
 * Answers frequent questions with the context, without AI.
 * @returns {{text:string, matched:boolean}} matched=false when the question is not understood.
 */
export function answerByRules(question, context) {
  const text = normalizeText(question);
  const period = detectPeriod(text);
  const data = context.ventas[period];

  // Out of scope: other businesses or personal data of customers (HU-14 C3 and C5).
  if (/competencia|otras? tiendas?|otros? negocios?|cedula|celular|telefono|direccion|clienta|cliente/.test(text)) {
    return { text: NO_INFO, matched: true };
  }

  if (/mas vendid|mejor vendid|se vend\w* mas|mas se vend|top\b/.test(text)) {
    const byVariant = /talla|color|variante/.test(text);
    const top = byVariant ? data.top_variantes : data.top_prendas;
    if (!top.length) return { text: `No hay ventas registradas ${PERIOD_TEXT[period]}.`, matched: true };
    const first = top[0];
    const name = byVariant ? first.variante : first.prenda;
    const ties = top.filter((r) => r.unidades === first.unidades).length;
    const extra = ties > 1 ? ` (empatada con ${ties - 1} más)` : '';
    return {
      text: `Lo más vendido ${PERIOD_TEXT[period]} fue ${name}: ${first.unidades} ${first.unidades === 1 ? 'unidad' : 'unidades'} (${money(first.total)})${extra}.`,
      matched: true,
    };
  }

  if (/cuanto (se )?vend|total vendido|cuantas ventas|como van las ventas|ventas de hoy|ventas por canal/.test(text)) {
    if (!data.ventas) return { text: `No hay ventas registradas ${PERIOD_TEXT[period]}.`, matched: true };
    const channels = Object.entries(data.por_canal)
      .map(([ch, v]) => `${ch} ${v.ventas} (${money(v.total)})`)
      .join(', ');
    return {
      text: `${PERIOD_TEXT[period].charAt(0).toUpperCase() + PERIOD_TEXT[period].slice(1)} hay ${data.ventas} ${data.ventas === 1 ? 'venta' : 'ventas'} por ${money(data.total)} (${data.unidades} prendas). Por canal: ${channels}.`,
      matched: true,
    };
  }

  const products = matchProducts(question, context.stock);
  if (products.length) return { text: answerStock(question, products), matched: true };

  if (/agotad|sin stock|se acabo|se agoto/.test(text)) {
    if (!context.agotadas.length) return { text: 'No hay variantes agotadas.', matched: true };
    return { text: `Variantes agotadas: ${list(context.agotadas)}.`, matched: true };
  }

  if (/stock bajo|por agotarse|reponer|poco stock|alerta/.test(text)) {
    if (!context.stock_bajo.length && !context.agotadas.length) {
      return { text: 'Todo el stock está sobre el límite.', matched: true };
    }
    const all = [...context.agotadas.map((a) => `${a}: 0`), ...context.stock_bajo];
    return { text: `Con ${context.limite_stock_bajo} unidades o menos: ${list(all)}.`, matched: true };
  }

  return { text: NO_INFO, matched: false };
}

export const SUGGESTED_QUESTIONS = [
  '¿Qué se agotó?',
  '¿Qué fue lo más vendido esta semana?',
  '¿Cuántos Amelie Dress quedan en talla M?',
  '¿Cuánto se vendió hoy?',
];
