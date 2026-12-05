// Fictitious demo data (no real customers). Builds a coherent history: initial stock entries,
// ~3 weeks of sales across the five channels and the resulting stock.
import { DEFAULT_SETTINGS } from '../core/catalog.js';
import { garmentPhoto, sampleReceipt } from './demoPhotos.js';

export const DEMO_PASSWORD = 'demo1234';

export const DEMO_USERS = [
  { id: 'u-admin', email: 'admin@demo.ec', fullName: 'Lucía Torres', role: 'admin' },
  { id: 'u-seller', email: 'vendedora@demo.ec', fullName: 'Ana Pérez', role: 'seller' },
  { id: 'u-seller2', email: 'vendedora2@demo.ec', fullName: 'Paola Ríos', role: 'seller' },
  { id: 'u-inventory', email: 'inventario@demo.ec', fullName: 'Rosa Vera', role: 'inventory' },
  { id: 'u-customer', email: 'clienta@demo.ec', fullName: 'María Ejemplo', role: 'customer' },
  { id: 'u-customer2', email: 'clienta2@demo.ec', fullName: 'Daniela Prueba', role: 'customer' },
];

// Fictitious customer data (HU-02). The cédula is invented with a valid check digit.
const DEMO_CUSTOMERS = [
  { userId: 'u-customer', phone: '0990000010', cedula: '1203456783', address: 'Av. Ejemplo 123 y Calle Ficticia, Babahoyo' },
  { userId: 'u-customer2', phone: '0990000020', cedula: null, address: 'Calle de Prueba 45, Quevedo' },
];

// Orders placed from the app (HU-08, HU-09): [customer, minutesAgo, status, delivery, [[product, size, color, qty]], extra]
const SEED_ORDERS = [
  ['u-customer', 60 * 24 * 9, 'delivered', 'shipping', [[3, 'S', 'Rosa', 1]], {}],
  ['u-customer', 60 * 24 * 2, 'shipped', 'shipping', [[2, 'M', 'Blanco', 1], [6, 'S', 'Blanco', 1]], {}],
  ['u-customer', 150, 'pending_payment', 'pickup', [[5, 'M', 'Negro', 1]], { rejection: 'El monto de la transferencia no coincide con el total' }],
  ['u-customer2', 35, 'payment_review', 'shipping', [[0, 'S', 'Rojo', 1], [1, 'S', 'Negro', 1]], { proof: true }],
];

// [name, category, price, active, [[size, color, finalStock], ...]]
const PRODUCTS = [
  ['Vestido Amelie', 'vestido', 80, true, [['S', 'Negro', 3], ['M', 'Negro', 2], ['L', 'Negro', 0], ['S', 'Rojo', 4], ['M', 'Rojo', 5], ['L', 'Rojo', 1]]],
  ['Falda short', 'falda', 35, true, [['S', 'Beige', 2], ['M', 'Beige', 4], ['L', 'Beige', 0], ['S', 'Negro', 6], ['M', 'Negro', 0], ['L', 'Negro', 5]]],
  ['Blusa Gardenia', 'blusa', 45, true, [['S', 'Blanco', 6], ['M', 'Blanco', 8], ['L', 'Blanco', 5], ['S', 'Lila', 2], ['M', 'Lila', 7], ['L', 'Lila', 4]]],
  ['Set Martini', 'conjunto', 60, true, [['S', 'Rosa', 5], ['M', 'Rosa', 3], ['L', 'Rosa', 6], ['S', 'Negro', 7], ['M', 'Negro', 9], ['L', 'Negro', 4]]],
  ['Corset Aurora', 'corset', 50, true, [['S', 'Negro', 4], ['M', 'Negro', 6], ['S', 'Champagne', 3], ['M', 'Champagne', 8]]],
  ['Pantalón palazzo', 'pantalon', 55, true, [['S', 'Negro', 9], ['M', 'Negro', 10], ['L', 'Negro', 7], ['S', 'Camel', 6], ['M', 'Camel', 5], ['L', 'Camel', 4]]],
  ['Body Luna', 'body', 30, true, [['S', 'Negro', 12], ['M', 'Negro', 10], ['L', 'Negro', 8], ['S', 'Blanco', 9], ['M', 'Blanco', 7], ['L', 'Blanco', 6]]],
  ['Vestido Valentina', 'vestido', 90, false, [['M', 'Rojo', 0]]],
];

// Variants that sell more often (product index, size, color, weight).
const POPULAR = [
  [1, 'M', 'Negro', 6], [1, 'M', 'Beige', 4], [1, 'S', 'Beige', 2], [0, 'M', 'Negro', 4], [0, 'L', 'Negro', 3],
  [3, 'M', 'Rosa', 3], [6, 'S', 'Negro', 3], [2, 'M', 'Blanco', 2], [4, 'S', 'Champagne', 2], [5, 'M', 'Negro', 2],
  [0, 'S', 'Rojo', 1], [2, 'S', 'Lila', 1], [6, 'M', 'Blanco', 1],
];
const CHANNEL_CYCLE = ['store', 'instagram', 'whatsapp', 'store', 'tiktok', 'instagram', 'web', 'whatsapp'];
const FAKE_CUSTOMERS = [
  ['María Ejemplo', '0990000001'],
  ['Daniela Prueba', '0990000002'],
  ['', '0990000003'],
  ['Karla Ficticia', ''],
];

/** Small deterministic random generator so the demo looks the same every time. */
function prng(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

export function buildSeed(now = new Date()) {
  const rand = prng(20261205);
  const nowMs = new Date(now).getTime();
  const db = {
    version: 1,
    users: DEMO_USERS.map((u) => ({ ...u, password: DEMO_PASSWORD, active: true, privacyVersion: null, privacyAcceptedAt: null })),
    products: [],
    variants: [],
    sales: [],
    saleItems: [],
    saleCustomers: [],
    movements: [],
    customers: DEMO_CUSTOMERS.map((c) => ({ ...c })),
    orders: [],
    orderItems: [],
    settings: { ...DEFAULT_SETTINGS },
    aiUsage: {},
    seq: { product: 0, variant: 0, sale: 150, movement: 0, order: 10 },
  };

  PRODUCTS.forEach(([name, category, price, active, variants]) => {
    const productId = ++db.seq.product;
    db.products.push({
      id: productId, name, category, price, photoUrl: garmentPhoto(category, variants[0][1]), active,
      createdBy: 'u-inventory', createdAt: new Date(nowMs - 30 * 864e5).toISOString(),
    });
    for (const [size, color, finalStock] of variants) {
      db.variants.push({ id: ++db.seq.variant, productId, size, color, stock: finalStock, active: true });
    }
  });
  const findVariant = (pIndex, size, color) =>
    db.variants.find((v) => v.productId === pIndex + 1 && v.size === size && v.color === color);

  // Sales: from 20 days ago to today. Today's sales are 30+ minutes old so they don't look duplicated.
  const weighted = POPULAR.flatMap(([p, size, color, w]) => Array(w).fill([p, size, color]));
  const plannedSales = [];
  for (let daysAgo = 20; daysAgo >= 0; daysAgo--) {
    const count = daysAgo === 0 ? 4 : 2 + Math.floor(rand() * 3);
    for (let k = 0; k < count; k++) {
      const minutesAgo = daysAgo === 0 ? 40 + k * 55 : daysAgo * 1440 - 600 + k * 97;
      const lines = [weighted[Math.floor(rand() * weighted.length)]];
      if (rand() < 0.25) lines.push(weighted[Math.floor(rand() * weighted.length)]);
      plannedSales.push({ createdAt: new Date(nowMs - minutesAgo * 60000).toISOString(), lines });
    }
  }
  plannedSales.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Initial stock = final stock + units sold + units reserved by orders, registered as an entry 25 days ago.
  const sold = new Map();
  for (const s of plannedSales) {
    for (const [p, size, color] of s.lines) {
      const v = findVariant(p, size, color);
      sold.set(v.id, (sold.get(v.id) || 0) + 1);
    }
  }
  for (const [, , , , lines] of SEED_ORDERS) {
    for (const [p, size, color, qty] of lines) {
      const v = findVariant(p, size, color);
      sold.set(v.id, (sold.get(v.id) || 0) + qty);
    }
  }
  const running = new Map();
  for (const v of db.variants) {
    const initial = v.stock + (sold.get(v.id) || 0);
    running.set(v.id, initial);
    if (initial > 0) {
      db.movements.push({
        id: ++db.seq.movement, variantId: v.id, type: 'entry', quantity: initial, stockAfter: initial,
        reason: 'Ingreso inicial desde el taller', saleId: null, createdBy: 'u-inventory',
        createdAt: new Date(nowMs - 25 * 864e5).toISOString(),
      });
    }
  }

  plannedSales.forEach((planned, i) => {
    const saleId = ++db.seq.sale;
    const items = new Map();
    for (const [p, size, color] of planned.lines) {
      const v = findVariant(p, size, color);
      items.set(v.id, (items.get(v.id) || 0) + 1);
    }
    let total = 0;
    for (const [variantId, quantity] of items) {
      const v = db.variants.find((x) => x.id === variantId);
      const product = db.products.find((p) => p.id === v.productId);
      total += quantity * product.price;
      db.saleItems.push({ saleId, variantId, quantity, unitPrice: product.price });
      const after = running.get(variantId) - quantity;
      running.set(variantId, after);
      db.movements.push({
        id: ++db.seq.movement, variantId, type: 'sale', quantity: -quantity, stockAfter: after,
        reason: `Venta #${String(saleId).padStart(4, '0')}`, saleId, createdBy: i % 3 === 0 ? 'u-seller2' : 'u-seller',
        createdAt: planned.createdAt,
      });
    }
    db.sales.push({
      id: saleId,
      channel: CHANNEL_CYCLE[i % CHANNEL_CYCLE.length],
      paymentMethod: 'transfer',
      total,
      clientRequestId: `seed-${saleId}`,
      duplicateConfirmed: false,
      sellerId: i % 3 === 0 ? 'u-seller2' : 'u-seller',
      createdAt: planned.createdAt,
    });
    if (i % 3 === 1) {
      const [name, phone] = FAKE_CUSTOMERS[i % FAKE_CUSTOMERS.length];
      db.saleCustomers.push({ saleId, name, phone });
    }
  });
  // Orders: each reserves its units when it is placed; paid ones also become an "App" sale.
  const timeline = SEED_ORDERS.map((o) => ({ o, at: nowMs - o[1] * 60000 })).sort((a, b) => a.at - b.at);
  for (const { o, at } of timeline) {
    const [customerId, , status, delivery, lines, extra] = o;
    const user = db.users.find((u) => u.id === customerId);
    const customer = db.customers.find((c) => c.userId === customerId);
    const orderId = ++db.seq.order;
    const createdAt = new Date(at).toISOString();
    let subtotal = 0;
    for (const [p, size, color, qty] of lines) {
      const v = findVariant(p, size, color);
      const product = db.products.find((x) => x.id === v.productId);
      subtotal += product.price * qty;
      db.orderItems.push({ orderId, variantId: v.id, quantity: qty, unitPrice: product.price, productName: product.name, size, color });
      const after = running.get(v.id) - qty;
      running.set(v.id, after);
      db.movements.push({
        id: ++db.seq.movement, variantId: v.id, type: 'order', quantity: -qty, stockAfter: after,
        reason: `Reserva · pedido #${String(orderId).padStart(4, '0')}`, saleId: null, orderId, createdBy: customerId, createdAt,
      });
    }
    const fee = delivery === 'shipping' ? db.settings.shippingFee : 0;
    const order = {
      id: orderId, customerId, status, deliveryMethod: delivery, customerName: user.fullName, customerPhone: customer.phone,
      shippingAddress: delivery === 'shipping' ? customer.address : null, subtotal, shippingFee: fee, total: subtotal + fee,
      clientRequestId: `seed-order-${orderId}`,
      paymentDueAt: new Date(at + db.settings.orderPaymentHours * 3600000).toISOString(),
      proofPath: null, proofName: null, proofType: null, proofUploadedAt: null,
      rejectionReason: extra.rejection || null, saleId: null, customerDeleted: false, createdAt, updatedAt: createdAt,
    };
    if (extra.proof || ['paid', 'shipped', 'ready_for_pickup', 'delivered'].includes(status)) {
      order.proofPath = sampleReceipt(order.total);
      order.proofName = 'comprobante.svg';
      order.proofType = 'image/svg+xml';
      order.proofUploadedAt = new Date(at + 10 * 60000).toISOString();
    }
    if (['paid', 'shipped', 'ready_for_pickup', 'delivered'].includes(status)) {
      const saleId = ++db.seq.sale;
      const saleAt = new Date(at + 40 * 60000).toISOString();
      db.sales.push({
        id: saleId, channel: 'app', paymentMethod: 'transfer', total: subtotal, clientRequestId: `seed-app-${saleId}`,
        duplicateConfirmed: false, sellerId: 'u-seller', createdAt: saleAt, cancelledAt: null,
      });
      for (const item of db.orderItems.filter((i) => i.orderId === orderId)) {
        db.saleItems.push({ saleId, variantId: item.variantId, quantity: item.quantity, unitPrice: item.unitPrice });
      }
      db.saleCustomers.push({ saleId, name: order.customerName, phone: order.customerPhone });
      order.saleId = saleId;
    }
    db.orders.push(order);
  }
  db.sales.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return db;
}
