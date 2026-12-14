// HU-21: assistant for customers. Pure logic (testable with node --test).
// The context only has what a customer may know: the public catalog with "Disponible"/"Agotada" by size
// and color (never exact quantities), the purchase rules and HER OWN orders (number, status, items, total).
// With Supabase the server builds the same context (SQL function customer_assistant_context); the app only
// builds it to answer by rules in demo mode or when the AI fails.
import { CATEGORY_LABELS, DELIVERY_LABELS, ORDER_STATUS_LABELS } from './catalog.js';
import { money, normalizeText } from './format.js';
import { orderNumber } from './orders.js';

export const CONTACT_URL = 'https://instagram.com/marielisa.ec';
export const NO_INFO = 'No tengo esa información';
export const MAX_CUSTOMER_QUESTION_CHARS = 300;
export const PICKUP_ADDRESS = 'Flores entre Malecón y General Barona, Babahoyo';

export const CUSTOMER_SUGGESTED_QUESTIONS = [
  '¿Qué me recomiendas en talla S?',
  '¿Cómo pago mi pedido?',
  '¿Cómo va mi pedido?',
  '¿Puedo retirar en la tienda?',
];

const AVAILABLE = 'Disponible';
const SOLD_OUT = 'Agotada';

/** "Disponible" or "Agotada". "Últimas unidades" is also shown as "Disponible": it hints at a quantity. */
export function customerAvailability(availability) {
  return availability === 'sold_out' ? SOLD_OUT : AVAILABLE;
}

/**
 * @param catalog   result of api.getCatalog() (variants with availability, without stock)
 * @param storeInfo result of api.getStoreInfo()
 * @param orders    result of api.listMyOrders()
 * @param customerId id of the customer who asks: orders of anyone else are dropped (defense in depth)
 */
export function buildCustomerContext({ catalog = [], storeInfo = {}, orders = [], customerId = null }) {
  const shippingFee = Number(storeInfo.shippingFee ?? 5);
  const hours = Number(storeInfo.orderPaymentHours ?? 48);
  return {
    tienda: {
      nombre: 'Marielisa Taller de Modas',
      ciudad: 'Babahoyo, Ecuador',
      contacto: 'Instagram @marielisa.ec (botón "Contactar a Marielisa")',
    },
    reglas_de_compra: {
      como_comprar: 'Elige la prenda, la talla y el color, agrégala al carrito, elige envío o retiro en tienda y confirma el pedido con tu cuenta.',
      pago: 'Solo por transferencia bancaria. Al confirmar el pedido, la app muestra los datos de la cuenta. Luego subes la foto o captura del comprobante en el pedido (hasta 5 MB) y la tienda verifica el pago.',
      plazo_para_pagar_horas: hours,
      envio: 'Envío a domicilio con tarifa fija.',
      tarifa_envio_usd: shippingFee,
      retiro_en_tienda: `Sin costo, en ${PICKUP_ADDRESS}.`,
    },
    catalogo: catalog.map((p) => ({
      prenda: p.name,
      categoria: CATEGORY_LABELS[p.category] || p.category,
      precio_usd: Number(p.price),
      tallas_y_colores: (p.variants || []).map((v) => ({ talla: v.size, color: v.color, disponibilidad: customerAvailability(v.availability) })),
    })),
    mis_pedidos: orders
      .filter((o) => !customerId || !o.customerId || o.customerId === customerId)
      .slice(0, 20)
      .map((o) => ({
        numero: orderNumber(o.id),
        fecha: String(o.createdAt || '').slice(0, 10),
        estado: ORDER_STATUS_LABELS[o.status] || o.status,
        entrega: DELIVERY_LABELS[o.deliveryMethod] || o.deliveryMethod,
        total_usd: Number(o.total),
        prendas: (o.items || []).map((i) => ({ prenda: i.productName, talla: i.size, color: i.color, cantidad: i.quantity })),
        ...(o.status === 'pending_payment' && o.rejectionReason ? { motivo_rechazo: o.rejectionReason } : {}),
        ...(o.status === 'pending_payment' && o.paymentDueAt ? { pagar_antes_de: o.paymentDueAt } : {}),
      })),
  };
}

/** True when an answer says the assistant does not know (the app then shows "Contactar a Marielisa"). */
export function isNoInfoAnswer(text) {
  return /no tengo esa informaci[oó]n/i.test(String(text || ''));
}

const noInfo = (extra = '') => ({
  text: `${NO_INFO}.${extra ? ' ' + extra : ''} Puedes escribirle a Marielisa con el botón "Contactar a Marielisa".`,
  unknown: true,
});

const GENERIC_WORDS = new Set(['dress', 'set', 'top', 'pant', 'vestido', 'blusa', 'la', 'el', 'de']);

function findProducts(q, catalog) {
  const full = catalog.filter((p) => q.includes(normalizeText(p.prenda)));
  if (full.length) return full;
  return catalog.filter((p) =>
    normalizeText(p.prenda)
      .split(/\s+/)
      .some((w) => w.length >= 4 && !GENERIC_WORDS.has(w) && new RegExp(`\\b${w}\\b`).test(q)),
  );
}

function findSize(question) {
  const m = String(question).match(/\btalla\s+([a-z0-9]+)\b/i) || String(question).match(/\b(XXS|XS|S|M|L|XL|XXL)\b/);
  return m ? m[1].toUpperCase() : null;
}

function availableSizes(p) {
  return [...new Set(p.tallas_y_colores.filter((v) => v.disponibilidad === AVAILABLE).map((v) => v.talla))];
}

function describeProduct(p, size) {
  const variants = size ? p.tallas_y_colores.filter((v) => normalizeText(v.talla) === normalizeText(size)) : p.tallas_y_colores;
  if (size && !variants.length) return `${p.prenda} no viene en talla ${size}.`;
  const ok = variants.filter((v) => v.disponibilidad === AVAILABLE).map((v) => `${v.talla} ${v.color}`);
  const out = variants.filter((v) => v.disponibilidad === SOLD_OUT).map((v) => `${v.talla} ${v.color}`);
  let text = `${p.prenda} (${money(p.precio_usd)}):`;
  if (ok.length) text += ` disponible en ${ok.join(', ')}`;
  if (out.length) text += `${ok.length ? ';' : ''} agotada en ${out.join(', ')}`;
  text += '.';
  if (size && !ok.length) {
    const others = availableSizes(p);
    text += others.length ? ` Hay en talla ${others.join(', ')}.` : ' Por ahora no hay otras tallas disponibles.';
  }
  return text;
}

function ordersAnswer(q, orders) {
  if (!orders.length) return { text: 'Aún no tienes pedidos. Cuando hagas uno, aquí te cuento su estado.' };
  const numbers = [...q.matchAll(/#?\b0*(\d{1,6})\b/g)].map((m) => orderNumber(Number(m[1])));
  const picked = orders.filter((o) => numbers.includes(o.numero));
  const list = (picked.length ? picked : orders.slice(0, 3)).map((o) => {
    const items = o.prendas.map((i) => `${i.prenda} ${i.talla}/${i.color} ×${i.cantidad}`).join(', ');
    const reason = o.motivo_rechazo ? ` Motivo del rechazo: ${o.motivo_rechazo}; sube otro comprobante en el pedido.` : '';
    return `Pedido ${o.numero}: ${o.estado} (${o.entrega}), total ${money(o.total_usd)}. Prendas: ${items}.${reason}`;
  });
  return { text: list.join(' ') };
}

/** Answers by rules with the same context (demo mode, AI unavailable or offline). Never invents. */
export function answerCustomerByRules(question, context) {
  const q = normalizeText(question);
  const rules = context.reglas_de_compra;
  const catalog = context.catalogo || [];

  // Out of the data: other customers, quantities, hours, the business's sales.
  if (/(otra|otras|otro) client|ventas? (de|del) (la )?(tienda|negocio)|cuanto vend/.test(q)) return noInfo();
  if (/horario|a que hora|abren|cierran|abierto|feriado|domingo/.test(q)) return noInfo();
  if (/\bcuant[oa]s?\b.*\b(quedan|queda|hay|unidades)\b|\bstock\b|\bexistencias\b/.test(q)) {
    const products = findProducts(q, catalog);
    if (products.length) {
      return { text: `No te puedo decir la cantidad exacta, solo si está disponible. ${products.slice(0, 3).map((p) => describeProduct(p, findSize(question))).join(' ')}` };
    }
    if (/\bstock\b|\bexistencias\b|unidades/.test(q)) return noInfo('Solo puedo decirte si una talla y un color están disponibles o agotados.');
  }

  if (/pag|transferenc|comprobante|deposit|cuenta bancaria|tarjeta/.test(q) && !/(va|esta|estado)\b.*pedido|pedido.*(va|esta|estado)\b/.test(q)) {
    const card = /tarjeta/.test(q) ? 'No se aceptan tarjetas. ' : '';
    return { text: `${card}${rules.pago} Tienes ${rules.plazo_para_pagar_horas} horas para subir el comprobante; si no, el pedido se cancela.` };
  }
  if (/pedido|compra|orden|mi paquete|llega|enviaron|estado/.test(q) && !/como (hago|hacer|compro) (un |el )?pedido/.test(q)) {
    return ordersAnswer(q, context.mis_pedidos || []);
  }
  if (/envi|retir|entrega|domicilio|tienda|delivery|direccion|donde (estan|queda)/.test(q)) {
    return { text: `Puedes elegir envío a domicilio (tarifa fija de ${money(rules.tarifa_envio_usd)}) o retiro en tienda ${rules.retiro_en_tienda.charAt(0).toLowerCase()}${rules.retiro_en_tienda.slice(1)}` };
  }
  if (/como (compro|comprar|hago|pido)|como funciona/.test(q)) return { text: rules.como_comprar };

  const size = findSize(question);
  const products = findProducts(q, catalog);
  if (products.length) return { text: products.slice(0, 3).map((p) => describeProduct(p, size)).join(' ') };

  if (/recomi|suger|que (me )?(pongo|uso)|busco|quiero|ideas?|que hay|tienen|vestido|blusa|pantalon|conjunto|falda/.test(q)) {
    const category = Object.values(CATEGORY_LABELS).find((label) => q.includes(normalizeText(label).replace(/e?s$/, '')));
    const stem = (color) => normalizeText(color).split(' ')[0];
    const allColors = [...new Set(catalog.flatMap((p) => p.tallas_y_colores.map((v) => v.color)))];
    const color = allColors.find((c) => stem(c).length >= 4 && new RegExp(`\\b${stem(c).replace(/[oa]$/, '')}[oa]?s?\\b`).test(q));
    const fits = (v) =>
      v.disponibilidad === AVAILABLE && (!size || normalizeText(v.talla) === normalizeText(size)) && (!color || stem(v.color) === stem(color));
    const pool = catalog.filter((p) => (!category || p.categoria === category) && p.tallas_y_colores.some(fits));
    const wanted = [size && `talla ${size}`, color && `color ${stem(color)}`].filter(Boolean).join(' y ');
    if (!pool.length) return noInfo(wanted ? `No encontré prendas disponibles en ${wanted}.` : '');
    const picks = pool.slice(0, 3).map((p) => {
      const colors = [...new Set(p.tallas_y_colores.filter(fits).map((v) => v.color))];
      return `${p.prenda} (${money(p.precio_usd)}, ${colors.join(' / ')})`;
    });
    return { text: `Te recomiendo${wanted ? ` en ${wanted}` : ''}: ${picks.join('; ')}. Míralas en el Catálogo.` };
  }
  return noInfo();
}
