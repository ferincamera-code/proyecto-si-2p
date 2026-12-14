// Demo mode: same interface as cloud.js, with fictitious data saved on the phone (src/services/storage.js,
// AsyncStorage). It reproduces the server rules (permissions, stock lock, duplicates, double tap) so the
// app can be shown and tested without Supabase. Reused from the web version with two additions: the
// recovery code and photos kept as a file address on the phone instead of inside the data.
import { AppError, OFFLINE_MESSAGE } from '../core/errors.js';
import { CHANNELS, DEFAULT_SETTINGS } from '../core/catalog.js';
import { STAFF_ROLES } from '../core/roles.js';
import { dayKey, saleNumber, variantLabel } from '../core/format.js';
import { computeMovement } from '../core/stock.js';
import { findDuplicate, normalizeItems, validateSale } from '../core/sales.js';
import { normalizeColor, normalizeSize, parsePrice, validateProduct, validateRegistration } from '../core/validate.js';
import { availabilityOf, canCancel, hasOrderInProgress, nextStatuses, orderNumber, validateCheckout, validateProofFile } from '../core/orders.js';
import { buildSeed } from './seed.js';
import { validateSettings } from '../core/settings.js';

const DB_KEY = 'marielisa-demo-db-v3';
export const DEMO_RECOVERY_CODE = '123456';
const SESSION_KEY = 'marielisa-demo-session';

/** localStorage when available; otherwise (private mode, blocked storage) an in-memory copy. */
function safeStorage() {
  try {
    const ls = globalThis.localStorage;
    ls.setItem('marielisa-test', '1');
    ls.removeItem('marielisa-test');
    return ls;
  } catch {
    const map = new Map();
    return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
  }
}

export function createLocalApi({
  storage = safeStorage(),
  now = () => new Date(),
  delayMs = 150,
  isOnline = () => globalThis.navigator?.onLine !== false,
} = {}) {
  const wait = () => new Promise((resolve) => setTimeout(resolve, delayMs));

  function load() {
    const raw = storage.getItem(DB_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        /* corrupted data: rebuild below */
      }
    }
    const db = buildSeed(now());
    save(db);
    return db;
  }
  function save(db) {
    storage.setItem(DB_KEY, JSON.stringify(db));
  }
  function requireOnline() {
    if (!isOnline()) throw new AppError('offline', OFFLINE_MESSAGE);
  }
  function currentUser(db) {
    const id = storage.getItem(SESSION_KEY);
    return id ? db.users.find((u) => u.id === id) || null : null;
  }
  function requireRole(db, roles = STAFF_ROLES) {
    const user = currentUser(db);
    if (!user) throw new AppError('auth', 'Tu sesión terminó. Vuelve a iniciar sesión');
    if (!user.active || !roles.includes(user.role)) {
      throw new AppError('forbidden', 'No tienes permiso para esta acción');
    }
    return user;
  }
  const publicUser = (u) =>
    u && {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      active: u.active,
      privacyVersion: u.privacyVersion,
      privacyAcceptedAt: u.privacyAcceptedAt,
    };
  const userName = (db, id) => db.users.find((u) => u.id === id)?.fullName || 'Usuaria';

  // ---------- Orders (same rules as the SQL functions) ----------
  function orderView(db, o) {
    return {
      id: o.id, customerId: o.customerId, status: o.status, deliveryMethod: o.deliveryMethod, customerName: o.customerName, customerPhone: o.customerPhone,
      shippingAddress: o.shippingAddress, subtotal: o.subtotal, shippingFee: o.shippingFee, total: o.total,
      paymentDueAt: o.paymentDueAt, proofUploadedAt: o.proofUploadedAt, hasProof: Boolean(o.proofPath), proofName: o.proofName,
      proofType: o.proofType, rejectionReason: o.rejectionReason, saleId: o.saleId, customerDeleted: o.customerDeleted,
      createdAt: o.createdAt, updatedAt: o.updatedAt,
      items: db.orderItems.filter((i) => i.orderId === o.id).map((i) => ({ ...i })),
    };
  }
  function cancelOrderInternal(db, order, reason, actorId) {
    for (const item of db.orderItems.filter((i) => i.orderId === order.id)) {
      const v = db.variants.find((x) => x.id === item.variantId);
      v.stock += item.quantity;
      db.movements.push({
        id: ++db.seq.movement, variantId: v.id, type: 'order_cancel', quantity: item.quantity, stockAfter: v.stock,
        reason: `${reason} · pedido ${orderNumber(order.id)}`, saleId: null, orderId: order.id, createdBy: actorId, createdAt: now().toISOString(),
      });
    }
    order.status = 'cancelled';
    order.updatedAt = now().toISOString();
    if (order.saleId) {
      const sale = db.sales.find((x) => x.id === order.saleId);
      if (sale) sale.cancelledAt = now().toISOString();
    }
  }
  /** HU-08 C5: cancels pending orders past their due time and returns their units. */
  function expireOverdue(db) {
    let changed = false;
    for (const o of db.orders) {
      if (o.status === 'pending_payment' && o.paymentDueAt < now().toISOString()) {
        cancelOrderInternal(db, o, 'Plazo de pago vencido', null);
        changed = true;
      }
    }
    return changed;
  }
  function findOrderFor(db, user, orderId) {
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new AppError('validation', 'El pedido no existe');
    const staff = ['admin', 'seller'].includes(user.role) && user.active;
    if (!staff && order.customerId !== user.id) throw new AppError('forbidden', 'El pedido no existe');
    return order;
  }

  function productsView(db) {
    return db.products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      photoUrl: p.photoUrl || '',
      active: p.active,
      hasSales: db.saleItems.some((i) => db.variants.find((v) => v.id === i.variantId)?.productId === p.id),
      variants: db.variants
        .filter((v) => v.productId === p.id)
        .map((v) => ({ id: v.id, productId: v.productId, size: v.size, color: v.color, stock: v.stock, active: v.active })),
    }));
  }

  function salesView(db, user, since) {
    const showCustomer = ['admin', 'seller'].includes(user.role); // HU-15 C3
    return db.sales
      .filter((s) => !since || s.createdAt >= new Date(since).toISOString())
      .map((s) => {
        const customer = db.saleCustomers.find((c) => c.saleId === s.id);
        return {
          id: s.id,
          channel: s.channel,
          total: s.total,
          createdAt: s.createdAt,
          sellerId: s.sellerId,
          sellerName: userName(db, s.sellerId),
          duplicateConfirmed: s.duplicateConfirmed,
          items: db.saleItems
            .filter((i) => i.saleId === s.id)
            .map((i) => ({ variantId: i.variantId, quantity: i.quantity, unitPrice: i.unitPrice })),
          customer: showCustomer && customer ? { name: customer.name, phone: customer.phone } : null,
          cancelledAt: s.cancelledAt || null,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  return {
    mode: 'demo',

    async init() {
      load();
    },

    async login(email, password) {
      await wait();
      const db = load();
      const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
      // HU-01 C3: same message whether the email or the password is wrong.
      if (!user || user.password !== password) throw new AppError('auth', 'Correo o contraseña incorrectos');
      storage.setItem(SESSION_KEY, user.id);
      return publicUser(user);
    },

    async logout() {
      storage.removeItem(SESSION_KEY);
    },

    async requestPasswordReset() {
      await wait();
      // Demo: no email is sent. The screen shows the same neutral message as with Supabase.
    },

    /** Demo: the code is always DEMO_RECOVERY_CODE (in Supabase it arrives by email). */
    async resetPasswordWithCode(email, code, password) {
      requireOnline();
      await wait();
      const db = load();
      const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!user || String(code).trim() !== DEMO_RECOVERY_CODE) {
        throw new AppError('validation', 'El código no es válido o ya venció. Pide uno nuevo');
      }
      user.password = password;
      save(db);
      storage.setItem(SESSION_KEY, user.id);
      return publicUser(user);
    },

    async updatePassword(password) {
      requireOnline();
      const db = load();
      const user = requireRole(db, ['admin', 'seller', 'inventory', 'customer']);
      user.password = password;
      save(db);
    },

    onPasswordRecovery() {},

    async getCurrentUser() {
      return publicUser(currentUser(load()));
    },

    async acceptPrivacy(version) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'seller', 'inventory', 'customer']);
      user.privacyVersion = version;
      user.privacyAcceptedAt = now().toISOString();
      save(db);
      return publicUser(user);
    },

    // ---------- Customers (HU-02, HU-07, HU-08, HU-16, HU-18) ----------

    async register({ fullName, email, phone, cedula = '', password, acceptedPrivacy, privacyVersion }) {
      requireOnline();
      await wait();
      const errors = validateRegistration({ fullName, email, phone, cedula, password, acceptedPrivacy });
      const first = Object.values(errors)[0];
      if (first) throw new AppError('validation', first, { errors });
      const db = load();
      const mail = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === mail)) {
        throw new AppError('validation', 'Este correo ya tiene una cuenta. Inicia sesión', { field: 'email' }); // HU-02 C4
      }
      const id = 'u-' + Math.random().toString(36).slice(2, 10);
      db.users.push({
        id, email: mail, fullName: fullName.trim(), role: 'customer', password, active: true,
        privacyVersion: privacyVersion || db.settings.privacyVersion, privacyAcceptedAt: now().toISOString(),
      });
      db.customers.push({ userId: id, phone: phone.trim(), cedula: String(cedula).trim() || null, address: null });
      save(db);
      storage.setItem(SESSION_KEY, id);
      return publicUser(db.users.find((u) => u.id === id));
    },

    async getCatalog() {
      await wait();
      const db = load();
      if (expireOverdue(db)) save(db);
      return db.products
        .filter((p) => p.active)
        .map((p) => ({
          id: p.id, name: p.name, category: p.category, price: p.price, photoUrl: p.photoUrl || '',
          variants: db.variants
            .filter((v) => v.productId === p.id && v.active)
            .map((v) => ({ id: v.id, size: v.size, color: v.color, availability: availabilityOf(v.stock) })),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    },

    async getStoreInfo() {
      const s = load().settings;
      return {
        shippingFee: s.shippingFee, orderPaymentHours: s.orderPaymentHours, bankName: s.bankName,
        bankAccountType: s.bankAccountType, bankAccountNumber: s.bankAccountNumber, bankAccountHolder: s.bankAccountHolder,
        privacyVersion: s.privacyVersion,
        customerAiDailyLimit: s.customerAiDailyLimit ?? DEFAULT_SETTINGS.customerAiDailyLimit,
      };
    },

    async getMyCustomerProfile() {
      const db = load();
      const user = requireRole(db, ['customer']);
      const c = db.customers.find((x) => x.userId === user.id);
      return c ? { phone: c.phone, cedula: c.cedula, address: c.address } : null;
    },

    async placeOrder({ items, delivery, address = '', clientRequestId }) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['customer']);
      const customer = db.customers.find((c) => c.userId === user.id);
      if (!customer) throw new AppError('forbidden', 'Inicia sesión con tu cuenta de clienta para pedir');
      const previous = db.orders.find((o) => o.clientRequestId === clientRequestId && o.customerId === user.id);
      if (previous) return { orderId: previous.id, total: previous.total, paymentDueAt: previous.paymentDueAt, replayed: true };
      expireOverdue(db);
      validateCheckout({ lines: items, delivery, address });
      const lines = normalizeItems(items);
      let cents = 0;
      for (const line of lines) {
        const v = db.variants.find((x) => x.id === line.variantId);
        const p = v && db.products.find((x) => x.id === v.productId);
        if (!v || !p || !p.active || !v.active) throw new AppError('validation', 'Una de las prendas ya no está disponible');
        if (v.stock < line.quantity) throw new AppError('no_stock', `Ya no hay stock de ${variantLabel(p.name, v)}`);
        cents += Math.round(p.price * 100) * line.quantity;
      }
      const orderId = ++db.seq.order;
      const createdAt = now().toISOString();
      const fee = delivery === 'shipping' ? Number(db.settings.shippingFee) : 0;
      for (const line of lines) {
        const v = db.variants.find((x) => x.id === line.variantId);
        const p = db.products.find((x) => x.id === v.productId);
        db.orderItems.push({ orderId, variantId: v.id, quantity: line.quantity, unitPrice: p.price, productName: p.name, size: v.size, color: v.color });
        v.stock -= line.quantity;
        db.movements.push({
          id: ++db.seq.movement, variantId: v.id, type: 'order', quantity: -line.quantity, stockAfter: v.stock,
          reason: `Reserva · pedido ${orderNumber(orderId)}`, saleId: null, orderId, createdBy: user.id, createdAt,
        });
      }
      const order = {
        id: orderId, customerId: user.id, status: 'pending_payment', deliveryMethod: delivery, customerName: user.fullName,
        customerPhone: customer.phone, shippingAddress: delivery === 'shipping' ? address.trim() : null,
        subtotal: cents / 100, shippingFee: fee, total: cents / 100 + fee, clientRequestId,
        paymentDueAt: new Date(now().getTime() + db.settings.orderPaymentHours * 3600000).toISOString(),
        proofPath: null, proofName: null, proofType: null, proofUploadedAt: null, rejectionReason: null, saleId: null,
        customerDeleted: false, createdAt, updatedAt: createdAt,
      };
      db.orders.push(order);
      if (delivery === 'shipping') customer.address = address.trim();
      save(db);
      return { orderId, total: order.total, paymentDueAt: order.paymentDueAt };
    },

    async listMyOrders() {
      await wait();
      const db = load();
      const user = requireRole(db, ['customer']);
      if (expireOverdue(db)) save(db);
      return db.orders
        .filter((o) => o.customerId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => orderView(db, o));
    },

    /** HU-08 C2 and C3. proof = { dataUrl, name, type, size }. */
    async uploadPaymentProof(orderId, proof) {
      requireOnline();
      const error = validateProofFile(proof);
      if (error) throw new AppError('validation', error);
      await wait();
      const db = load();
      const user = requireRole(db, ['customer']);
      expireOverdue(db);
      const order = findOrderFor(db, user, orderId);
      if (order.status === 'cancelled') throw new AppError('validation', 'El pedido fue cancelado porque venció el plazo de pago');
      if (order.status !== 'pending_payment') throw new AppError('validation', 'Este pedido ya no espera un comprobante');
      Object.assign(order, {
        proofPath: proof.dataUrl || 'pdf', proofName: proof.name || 'comprobante', proofType: proof.type,
        proofUploadedAt: now().toISOString(), status: 'payment_review', rejectionReason: null, updatedAt: now().toISOString(),
      });
      save(db);
      return orderView(db, order);
    },

    async listOrders({ status = null } = {}) {
      await wait();
      const db = load();
      requireRole(db, ['admin', 'seller']);
      if (expireOverdue(db)) save(db);
      return db.orders
        .filter((o) => !status || o.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => orderView(db, o));
    },

    async getProofUrl(orderId) {
      const db = load();
      const user = requireRole(db, ['admin', 'seller', 'customer']);
      const order = findOrderFor(db, user, orderId);
      return order.proofPath && order.proofPath !== 'pdf' ? order.proofPath : null;
    },

    async reviewPayment(orderId, approve, reason = '') {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'seller']);
      const order = findOrderFor(db, user, orderId);
      if (order.status !== 'payment_review') throw new AppError('validation', 'El pedido no está en "Pago por verificar"');
      if (!approve) {
        if (!String(reason).trim()) throw new AppError('validation', 'Escribe el motivo del rechazo');
        Object.assign(order, {
          status: 'pending_payment', rejectionReason: String(reason).trim().slice(0, 200), proofPath: null,
          paymentDueAt: new Date(now().getTime() + db.settings.orderPaymentHours * 3600000).toISOString(), updatedAt: now().toISOString(),
        });
        save(db);
        return orderView(db, order);
      }
      const saleId = ++db.seq.sale;
      db.sales.push({
        id: saleId, channel: 'app', paymentMethod: 'transfer', total: order.subtotal, clientRequestId: `order-${order.id}`,
        duplicateConfirmed: false, sellerId: user.id, createdAt: now().toISOString(), cancelledAt: null,
      });
      for (const item of db.orderItems.filter((i) => i.orderId === order.id)) {
        db.saleItems.push({ saleId, variantId: item.variantId, quantity: item.quantity, unitPrice: item.unitPrice });
      }
      if (order.customerName || order.customerPhone) db.saleCustomers.push({ saleId, name: order.customerName, phone: order.customerPhone });
      Object.assign(order, { status: 'paid', saleId, rejectionReason: null, updatedAt: now().toISOString() });
      save(db);
      return orderView(db, order);
    },

    async setOrderStatus(orderId, status) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'seller']);
      const order = findOrderFor(db, user, orderId);
      if (!nextStatuses(order).includes(status)) throw new AppError('validation', 'Ese cambio de estado no está permitido');
      order.status = status;
      order.updatedAt = now().toISOString();
      save(db);
      return orderView(db, order);
    },

    async cancelOrder(orderId) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'seller']);
      const order = findOrderFor(db, user, orderId);
      if (!canCancel(order)) throw new AppError('validation', 'Este pedido ya no se puede cancelar');
      cancelOrderInternal(db, order, 'Cancelado por la tienda', user.id);
      save(db);
      return orderView(db, order);
    },

    /** HU-16: deletes the customer's personal data; her purchases stay as "Clienta eliminada". */
    async deleteMyAccount() {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['customer']);
      const mine = db.orders.filter((o) => o.customerId === user.id);
      if (hasOrderInProgress(mine)) {
        throw new AppError('validation', 'Tienes un pedido en curso; podrás eliminar tu cuenta cuando se entregue o cancele');
      }
      for (const o of mine) {
        if (['pending_payment', 'payment_review'].includes(o.status)) cancelOrderInternal(db, o, 'Cuenta eliminada', null);
        if (o.saleId) {
          const sc = db.saleCustomers.find((c) => c.saleId === o.saleId);
          if (sc) Object.assign(sc, { name: 'Clienta eliminada', phone: '' });
        }
        Object.assign(o, {
          customerId: null, customerName: 'Clienta eliminada', customerPhone: null, shippingAddress: null,
          proofPath: null, customerDeleted: true, updatedAt: now().toISOString(),
        });
      }
      db.customers = db.customers.filter((c) => c.userId !== user.id);
      db.users = db.users.filter((u) => u.id !== user.id);
      for (const key of Object.keys(db.aiUsage)) if (key.startsWith(user.id + '|')) delete db.aiUsage[key];
      save(db);
      storage.removeItem(SESSION_KEY);
    },

    async getSettings() {
      const db = load();
      requireRole(db);
      return { ...db.settings };
    },

    async updateSettings(changes) {
      requireOnline();
      await wait();
      const db = load();
      requireRole(db, ['admin']);
      const next = validateSettings(changes);
      Object.assign(db.settings, next);
      save(db);
      return { ...db.settings };
    },

    async listProducts() {
      await wait();
      const db = load();
      requireRole(db);
      return productsView(db);
    },

    async saveProduct({ id, name, category, price, active = true, newVariants = [], photo = null }) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'inventory']);
      const existing = id ? db.variants.filter((v) => v.productId === id) : [];
      const errors = validateProduct({ name, category, price, newVariants }, existing);
      const first = Object.values(errors)[0];
      if (first) throw new AppError('validation', first, { errors });
      let product = id ? db.products.find((p) => p.id === id) : null;
      if (id && !product) throw new AppError('validation', 'La prenda no existe');
      if (!product) {
        product = { id: ++db.seq.product, createdBy: user.id, createdAt: now().toISOString(), photoUrl: '' };
        db.products.push(product);
      }
      Object.assign(product, { name: name.trim(), category, price: parsePrice(price), active: Boolean(active) });
      if (photo?.dataUrl) product.photoUrl = photo.dataUrl;
      for (const v of newVariants) {
        db.variants.push({ id: ++db.seq.variant, productId: product.id, size: normalizeSize(v.size), color: normalizeColor(v.color), stock: 0, active: true });
      }
      save(db);
      return productsView(db).find((p) => p.id === product.id);
    },

    async adjustStock({ variantId, type, value, reason }) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'inventory']);
      const variant = db.variants.find((v) => v.id === variantId);
      if (!variant) throw new AppError('validation', 'La variante no existe');
      const result = computeMovement({ type, currentStock: variant.stock, value, reason });
      variant.stock = result.stockAfter;
      db.movements.push({
        id: ++db.seq.movement, variantId, type, quantity: result.quantity, stockAfter: result.stockAfter,
        reason: result.reason, saleId: null, createdBy: user.id, createdAt: now().toISOString(),
      });
      save(db);
      return { stockAfter: result.stockAfter };
    },

    /** Stock movements, newest first. Filters: variantId and/or since (ISO date). */
    async listMovements({ variantId = null, since = null, limit = 30 } = {}) {
      await wait();
      const db = load();
      requireRole(db);
      const from = since ? new Date(since).toISOString() : null;
      return db.movements
        .filter((m) => (variantId == null || m.variantId === variantId) && (!from || m.createdAt >= from))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
        .slice(0, limit)
        .map((m) => ({ ...m, createdByName: userName(db, m.createdBy) }));
    },

    async listSales({ since } = {}) {
      await wait();
      const db = load();
      const user = requireRole(db);
      return salesView(db, user, since);
    },

    /**
     * Same contract as the register_sale() server function.
     * @returns {{status:'ok', saleId, total, replayed?} | {status:'duplicate', duplicateOf}}
     */
    async registerSale({ channel, items, customerName = '', customerPhone = '', clientRequestId, forceDuplicate = false }) {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['admin', 'seller']);
      validateSale({ channel, items, customerPhone });
      if (!CHANNELS.includes(channel)) throw new AppError('validation', 'Elige el canal de venta');

      // HU-10 C2: a repeated request id returns the sale already registered.
      const previous = db.sales.find((s) => s.clientRequestId === clientRequestId);
      if (previous) return { status: 'ok', saleId: previous.id, total: previous.total, replayed: true };

      const lines = normalizeItems(items);
      for (const line of lines) {
        const v = db.variants.find((x) => x.id === line.variantId);
        const p = v && db.products.find((x) => x.id === v.productId);
        if (!v || !p || !p.active || !v.active) throw new AppError('validation', 'Una de las prendas ya no está disponible');
        // HU-06 C3: the stock is checked again at the moment of saving.
        if (v.stock < line.quantity) throw new AppError('no_stock', `Ya no hay stock de ${variantLabel(p.name, v)}`);
      }

      const candidate = { channel, items: lines, customerPhone };
      const dup = findDuplicate(salesView(db, { role: 'admin' }), candidate, {
        windowMinutes: db.settings.duplicateWindowMinutes,
        now: now(),
      });
      if (dup && !forceDuplicate) return { status: 'duplicate', duplicateOf: dup.id };

      const saleId = ++db.seq.sale;
      const createdAt = now().toISOString();
      let cents = 0;
      for (const line of lines) {
        const v = db.variants.find((x) => x.id === line.variantId);
        const p = db.products.find((x) => x.id === v.productId);
        cents += Math.round(p.price * 100) * line.quantity;
        db.saleItems.push({ saleId, variantId: v.id, quantity: line.quantity, unitPrice: p.price });
        v.stock -= line.quantity;
        db.movements.push({
          id: ++db.seq.movement, variantId: v.id, type: 'sale', quantity: -line.quantity, stockAfter: v.stock,
          reason: `Venta ${saleNumber(saleId)}`, saleId, createdBy: user.id, createdAt,
        });
      }
      db.sales.push({
        id: saleId, channel, paymentMethod: 'transfer', total: cents / 100, clientRequestId,
        duplicateConfirmed: Boolean(dup && forceDuplicate), sellerId: user.id, createdAt,
      });
      const name = String(customerName).trim().slice(0, 80);
      const phone = String(customerPhone).trim();
      if (name || phone) db.saleCustomers.push({ saleId, name, phone }); // HU-15 C4: optional
      save(db);
      return { status: 'ok', saleId, total: cents / 100 };
    },

    async getAiUsageToday() {
      const db = load();
      const user = requireRole(db, [...STAFF_ROLES, 'customer']);
      return db.aiUsage[`${user.id}|${dayKey(now())}`] || 0;
    },

    /** Demo mode has no AI: it counts the query (HU-14 C6) and asks the view to answer by rules. */
    async askAssistant() {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db);
      const key = `${user.id}|${dayKey(now())}`;
      const used = db.aiUsage[key] || 0;
      if (used >= db.settings.aiDailyLimit) throw new AppError('ai_limit', 'Llegaste al límite de consultas de hoy');
      db.aiUsage[key] = used + 1;
      save(db);
      throw new AppError('ai_unavailable', 'Modo demostración: respuesta calculada sin IA', { demo: true });
    },

    /**
     * HU-21: customer assistant in demo mode. The role comes from the session (never from the screen):
     * only a customer can use it, with her own daily limit. Demo has no AI, so the screen answers by rules.
     */
    async askCustomerAssistant() {
      requireOnline();
      await wait();
      const db = load();
      const user = requireRole(db, ['customer']);
      const limit = db.settings.customerAiDailyLimit ?? DEFAULT_SETTINGS.customerAiDailyLimit;
      const key = `${user.id}|${dayKey(now())}`;
      const used = db.aiUsage[key] || 0;
      if (used >= limit) throw new AppError('ai_limit', 'Llegaste al límite de consultas de hoy');
      db.aiUsage[key] = used + 1;
      save(db);
      throw new AppError('ai_unavailable', 'Modo demostración: respuesta calculada sin IA', { demo: true });
    },

    /** Demo only: restores the fictitious data. */
    async resetDemo() {
      storage.removeItem(DB_KEY);
      load();
    },
  };
}
