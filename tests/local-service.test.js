// Demo-mode service (js/services/local.js): same rules as the server functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalApi } from '../mobile/src/services/local.js';
import { memoryStorage } from './fixtures.js';

function setup({ online = true } = {}) {
  const storage = memoryStorage();
  const state = { online };
  const api = createLocalApi({ storage, delayMs: 0, isOnline: () => state.online });
  return { api, storage, state };
}
const as = async (api, email) => api.login(email, 'demo1234');
async function variantOf(api, productName, size, color) {
  const p = (await api.listProducts()).find((x) => x.name === productName);
  return p.variants.find((v) => v.size === size && v.color === color);
}

test('HU-01 C3: contraseña incorrecta muestra un mensaje que no dice qué falló', async () => {
  const { api } = setup();
  await assert.rejects(api.login('vendedora@demo.ec', 'mala'), { message: 'Correo o contraseña incorrectos' });
  await assert.rejects(api.login('noexiste@demo.ec', 'demo1234'), { message: 'Correo o contraseña incorrectos' });
});

test('HU-06 C1: venta por Instagram descuenta el stock y devuelve el número de venta', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  const before = await variantOf(api, 'Royal Top', 'M', 'Vino');
  const t0 = Date.now();
  const r = await api.registerSale({ channel: 'instagram', items: [{ variantId: before.id, quantity: 1 }], clientRequestId: 'req-1' });
  assert.equal(r.status, 'ok');
  assert.ok(r.saleId > 0);
  assert.equal(r.total, 35);
  assert.ok(Date.now() - t0 < 3000, 'menos de 3 segundos');
  assert.equal((await variantOf(api, 'Royal Top', 'M', 'Vino')).stock, before.stock - 1);
});

test('HU-06 C3: dos celulares venden la última unidad; el segundo recibe "Ya no hay stock de …"', async () => {
  const { storage } = setup();
  const phoneA = createLocalApi({ storage, delayMs: 0, isOnline: () => true });
  await as(phoneA, 'inventario@demo.ec');
  const v = await variantOf(phoneA, 'Amelie Dress', 'M', 'Verde salvia');
  await phoneA.adjustStock({ variantId: v.id, type: 'adjustment', value: 1, reason: 'Conteo físico' });
  await as(phoneA, 'vendedora@demo.ec');
  await phoneA.registerSale({ channel: 'store', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'a' });
  // phone B (same database) had loaded the stock before and tries to sell it too
  await assert.rejects(
    phoneA.registerSale({ channel: 'whatsapp', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'b' }),
    { code: 'no_stock', message: 'Ya no hay stock de Amelie Dress M / Verde salvia' },
  );
});

test('HU-10 C2: el mismo intento enviado dos veces guarda una sola venta', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  const v = await variantOf(api, 'Blusa Ópera', 'S', 'Blanco');
  const payload = { channel: 'store', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'same-id' };
  const [a, b] = await Promise.all([api.registerSale(payload), api.registerSale(payload)]);
  assert.equal(a.saleId, b.saleId);
  assert.equal((await variantOf(api, 'Blusa Ópera', 'S', 'Blanco')).stock, v.stock - 1);
});

test('HU-10 C1 y C3: venta repetida avisa con el número; "Registrar de todas formas" la marca', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  const v = await variantOf(api, 'Blusa Ópera', 'M', 'Blanco');
  const first = await api.registerSale({ channel: 'tiktok', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'x1' });
  const second = await api.registerSale({ channel: 'tiktok', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'x2' });
  assert.deepEqual(second, { status: 'duplicate', duplicateOf: first.saleId });
  const forced = await api.registerSale({ channel: 'tiktok', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'x2', forceDuplicate: true });
  assert.equal(forced.status, 'ok');
  const sale = (await api.listSales()).find((s) => s.id === forced.saleId);
  assert.equal(sale.duplicateConfirmed, true);
  assert.equal(sale.sellerName, 'Ana Pérez');
});

test('HU-15 C3 y C4: la encargada no ve datos de clientas; la venta sin datos se guarda', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  const v = await variantOf(api, 'Martini Set', 'S', 'Vino');
  const withData = await api.registerSale({ channel: 'whatsapp', items: [{ variantId: v.id, quantity: 1 }], customerName: 'Clienta Prueba', customerPhone: '0990000005', clientRequestId: 'c1' });
  const without = await api.registerSale({ channel: 'store', items: [{ variantId: v.id, quantity: 2 }], clientRequestId: 'c2' });
  assert.equal(without.status, 'ok');
  assert.equal((await api.listSales()).find((s) => s.id === withData.saleId).customer.phone, '0990000005');
  await as(api, 'inventario@demo.ec');
  const seen = await api.listSales();
  assert.ok(seen.length > 0);
  assert.ok(seen.every((s) => s.customer === null));
});

test('HU-11 C2: sin conexión no se guarda y se avisa', async () => {
  const { api, state } = setup();
  await as(api, 'vendedora@demo.ec');
  const v = await variantOf(api, 'Blusa Ópera', 'L', 'Blanco');
  const count = (await api.listSales()).length;
  state.online = false;
  await assert.rejects(
    api.registerSale({ channel: 'store', items: [{ variantId: v.id, quantity: 1 }], clientRequestId: 'off' }),
    { code: 'offline', message: 'Sin conexión. No se guardó; intenta de nuevo' },
  );
  state.online = true;
  assert.equal((await api.listSales()).length, count);
});

test('HU-04 y HU-05: la vendedora no puede crear prendas ni ajustar stock', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  await assert.rejects(api.saveProduct({ name: 'X', category: 'blusa', price: 10, newVariants: [{ size: 'M', color: 'Negro' }] }), { code: 'forbidden' });
  await assert.rejects(api.adjustStock({ variantId: 1, type: 'entry', value: 1, reason: 'x' }), { code: 'forbidden' });
});

test('HU-04 C1 y C4: la encargada crea 6 variantes en 0 y al desactivar se conserva la prenda', async () => {
  const { api } = setup();
  await as(api, 'inventario@demo.ec');
  const p = await api.saveProduct({
    name: 'Blusa Prueba', category: 'blusa', price: '45',
    newVariants: [['S', 'Negro'], ['M', 'Negro'], ['L', 'Negro'], ['S', 'Rojo'], ['M', 'Rojo'], ['L', 'Rojo']].map(([size, color]) => ({ size, color })),
  });
  assert.equal(p.variants.length, 6);
  assert.ok(p.variants.every((v) => v.stock === 0));
  const off = await api.saveProduct({ id: p.id, name: p.name, category: p.category, price: p.price, active: false });
  assert.equal(off.active, false);
  assert.ok((await api.listProducts()).some((x) => x.id === p.id));
});

test('HU-14 C6: después de 30 consultas en el día aparece el límite', async () => {
  const { api } = setup();
  await as(api, 'vendedora@demo.ec');
  for (let i = 0; i < 30; i++) await assert.rejects(api.askAssistant('x', {}), { code: 'ai_unavailable' });
  await assert.rejects(api.askAssistant('x', {}), { code: 'ai_limit', message: 'Llegaste al límite de consultas de hoy' });
  assert.equal(await api.getAiUsageToday(), 30);
});

test('HU-15 C2: aceptar la política guarda versión y fecha', async () => {
  const { api } = setup();
  await as(api, 'admin@demo.ec');
  const user = await api.acceptPrivacy('1.0');
  assert.equal(user.privacyVersion, '1.0');
  assert.ok(user.privacyAcceptedAt);
});
