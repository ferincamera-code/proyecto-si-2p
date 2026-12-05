// Customer purchases in demo mode (js/services/local.js): same rules as the SQL functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalApi } from '../js/services/local.js';
import { memoryStorage } from './fixtures.js';

function setup(nowRef = { t: Date.now() }) {
  const storage = memoryStorage();
  const api = createLocalApi({ storage, delayMs: 0, isOnline: () => true, now: () => new Date(nowRef.t) });
  return { api, storage, nowRef };
}
const PROOF = { dataUrl: 'data:image/png;base64,AAAA', name: 'comprobante.png', type: 'image/png', size: 1000 };
async function variant(api, productName, size, color) {
  const p = (await api.getCatalog()).find((x) => x.name === productName);
  return { product: p, variant: p.variants.find((v) => v.size === size && v.color === color) };
}
async function stockOf(api, productName, size, color) {
  await api.login('inventario@demo.ec', 'demo1234');
  const p = (await api.listProducts()).find((x) => x.name === productName);
  return p.variants.find((v) => v.size === size && v.color === color).stock;
}
async function newCustomer(api, email = 'nueva@demo.ec') {
  return api.register({ fullName: 'Nueva Clienta', email, phone: '0990000099', cedula: '', password: 'segura123', acceptedPrivacy: true, privacyVersion: '1.0' });
}

test('HU-02 C1, C2 y C4: registro sin cédula entra como clienta; el correo repetido se rechaza', async () => {
  const { api } = setup();
  const user = await newCustomer(api);
  assert.equal(user.role, 'customer');
  assert.ok(user.privacyAcceptedAt, 'HU-15: queda la aceptación de la política');
  assert.equal((await api.getMyCustomerProfile()).cedula, null);
  await assert.rejects(newCustomer(api), { message: 'Este correo ya tiene una cuenta. Inicia sesión' });
  await assert.rejects(api.register({ fullName: 'X', email: 'x@demo.ec', phone: '0990000098', cedula: '1203456789', password: 'segura123', acceptedPrivacy: true }), { message: 'Cédula no válida' });
});

test('HU-07: el catálogo es público y no muestra cantidades', async () => {
  const { api } = setup();
  const catalog = await api.getCatalog();
  assert.ok(catalog.length > 0);
  assert.ok(catalog.every((p) => p.photoUrl), 'todas las prendas tienen foto');
  assert.ok(catalog.every((p) => p.variants.every((v) => !('stock' in v) && ['available', 'last_units', 'sold_out'].includes(v.availability))));
});

test('HU-08 C1 y C7: el pedido reserva las unidades, queda "Pendiente de pago" y el total incluye $5 de envío', async () => {
  const { api } = setup();
  const before = await stockOf(api, 'Body Luna', 'S', 'Negro');
  await newCustomer(api);
  const { variant: v } = await variant(api, 'Body Luna', 'S', 'Negro');
  const r = await api.placeOrder({ items: [{ variantId: v.id, quantity: 2 }], delivery: 'shipping', address: 'Calle 1, Babahoyo', clientRequestId: 'o1' });
  assert.equal(r.total, 65);
  const [order] = await api.listMyOrders();
  assert.equal(order.status, 'pending_payment');
  assert.equal(order.items[0].productName, 'Body Luna');
  assert.equal(await stockOf(api, 'Body Luna', 'S', 'Negro'), before - 2);
});

test('HU-08 C4: con envío y sin dirección el pedido no se crea', async () => {
  const { api } = setup();
  await newCustomer(api);
  const { variant: v } = await variant(api, 'Body Luna', 'S', 'Negro');
  await assert.rejects(api.placeOrder({ items: [{ variantId: v.id, quantity: 1 }], delivery: 'shipping', address: '', clientRequestId: 'o2' }), {
    message: 'Ingresa tu dirección de envío',
  });
  assert.equal((await api.listMyOrders()).length, 0);
});

test('HU-08 C2 y C3, HU-09 C1 y C2, HU-18 C2: comprobante, rechazo con motivo, nuevo comprobante y venta del canal App', async () => {
  const { api } = setup();
  await newCustomer(api);
  const { variant: v } = await variant(api, 'Set Martini', 'M', 'Negro');
  const { orderId } = await api.placeOrder({ items: [{ variantId: v.id, quantity: 1 }], delivery: 'pickup', clientRequestId: 'o3' });
  await assert.rejects(api.uploadPaymentProof(orderId, { name: 'x.txt', type: 'text/plain', size: 10 }), { message: 'Sube una imagen o PDF de hasta 5 MB' });
  assert.equal((await api.listMyOrders())[0].status, 'pending_payment', 'C3: el pedido no cambia');
  await api.uploadPaymentProof(orderId, PROOF);
  assert.equal((await api.listMyOrders())[0].status, 'payment_review');

  await api.login('vendedora@demo.ec', 'demo1234');
  await assert.rejects(api.reviewPayment(orderId, false, ''), { message: 'Escribe el motivo del rechazo' });
  await api.reviewPayment(orderId, false, 'El monto no coincide');
  await api.login('nueva@demo.ec', 'segura123');
  const rejected = (await api.listMyOrders())[0];
  assert.equal(rejected.status, 'pending_payment');
  assert.equal(rejected.rejectionReason, 'El monto no coincide');
  await api.uploadPaymentProof(orderId, PROOF);

  await api.login('vendedora@demo.ec', 'demo1234');
  const paid = await api.reviewPayment(orderId, true);
  assert.equal(paid.status, 'paid');
  const sale = (await api.listSales()).find((s) => s.id === paid.saleId);
  assert.equal(sale.channel, 'app');
  assert.equal(sale.total, 60);
});

test('HU-09 C3 y C4: solo transiciones válidas; cancelar devuelve las unidades', async () => {
  const { api } = setup();
  await newCustomer(api);
  const { variant: v } = await variant(api, 'Pantalón palazzo', 'M', 'Negro');
  const { orderId } = await api.placeOrder({ items: [{ variantId: v.id, quantity: 3 }], delivery: 'shipping', address: 'Calle 2', clientRequestId: 'o4' });
  await api.login('vendedora@demo.ec', 'demo1234');
  await assert.rejects(api.setOrderStatus(orderId, 'shipped'), { message: 'Ese cambio de estado no está permitido' });
  const before = await stockOf(api, 'Pantalón palazzo', 'M', 'Negro');
  await api.login('vendedora@demo.ec', 'demo1234');
  await api.cancelOrder(orderId);
  assert.equal(await stockOf(api, 'Pantalón palazzo', 'M', 'Negro'), before + 3);
});

test('HU-08 C5: a las 48 horas sin comprobante el pedido se cancela y el stock vuelve', async () => {
  const nowRef = { t: Date.now() };
  const { api } = setup(nowRef);
  const before = await stockOf(api, 'Corset Aurora', 'M', 'Negro');
  await newCustomer(api);
  const { variant: v } = await variant(api, 'Corset Aurora', 'M', 'Negro');
  await api.placeOrder({ items: [{ variantId: v.id, quantity: 1 }], delivery: 'pickup', clientRequestId: 'o5' });
  nowRef.t += 48 * 3600 * 1000 + 60000;
  assert.equal((await api.listMyOrders())[0].status, 'cancelled');
  assert.equal(await stockOf(api, 'Corset Aurora', 'M', 'Negro'), before);
});

test('HU-01 C2 y privacidad: la encargada no ve pedidos; una clienta no ve los de otra', async () => {
  const { api } = setup();
  await api.login('inventario@demo.ec', 'demo1234');
  await assert.rejects(api.listOrders(), { code: 'forbidden' });
  await newCustomer(api, 'otra@demo.ec');
  assert.equal((await api.listMyOrders()).length, 0, 'no ve los pedidos de María ni de Daniela');
  await assert.rejects(api.uploadPaymentProof(14, PROOF), { code: 'forbidden' });
});

test('HU-16 C1–C3: con un pedido enviado no se borra; sin pedidos en curso se borra y sus compras quedan como "Clienta eliminada"', async () => {
  const { api } = setup();
  await api.login('clienta@demo.ec', 'demo1234');
  await assert.rejects(api.deleteMyAccount(), { message: 'Tienes un pedido en curso; podrás eliminar tu cuenta cuando se entregue o cancele' });

  await api.login('clienta2@demo.ec', 'demo1234');
  const mine = await api.listMyOrders();
  await api.deleteMyAccount();
  await assert.rejects(api.login('clienta2@demo.ec', 'demo1234'), { message: 'Correo o contraseña incorrectos' });
  await api.login('admin@demo.ec', 'demo1234');
  const orders = (await api.listOrders()).filter((o) => mine.some((m) => m.id === o.id));
  assert.ok(orders.every((o) => o.customerName === 'Clienta eliminada' && !o.customerPhone && !o.shippingAddress && !o.hasProof));
});
