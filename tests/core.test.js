// Unit tests of the pure logic (mobile/src/core). Run from the repository root: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { combineVariants, validatePhone, validatePrice, validateProduct } from '../mobile/src/core/validate.js';
import { computeMovement, lowStockAlerts } from '../mobile/src/core/stock.js';
import { findDuplicate, normalizeItems, summarizeSales, topSellers, validateSale, periodStart, salesSince } from '../mobile/src/core/sales.js';
import { canOpenRoute, homeRouteFor, can } from '../mobile/src/core/roles.js';
import { esc, money } from '../mobile/src/core/format.js';
import { NOW, minutesAgo, products, sales } from './fixtures.js';

// ---------- HU-04 Registrar una prenda ----------
test('HU-04 C1: 3 tallas × 2 colores generan 6 variantes', () => {
  const variants = combineVariants(['S', 'M', 'L'], ['negro', 'Rojo']);
  assert.equal(variants.length, 6);
  assert.deepEqual(validateProduct({ name: 'Vestido Amelie', category: 'vestido', price: '80', newVariants: variants }), {});
});

test('HU-04 C2: precio vacío, 0 o negativo muestra "Ingresa un precio mayor a $0"', () => {
  for (const price of ['', '0', '-5', 'abc']) assert.equal(validatePrice(price), 'Ingresa un precio mayor a $0');
  assert.equal(validatePrice('35,50'), null);
});

test('HU-04 C3: variante repetida muestra "La variante M / Negro ya existe"', () => {
  const errors = validateProduct(
    { name: 'Falda', category: 'falda', price: 35, newVariants: [{ size: 'm', color: 'negro' }] },
    [{ size: 'M', color: 'Negro' }],
  );
  assert.equal(errors.variants, 'La variante M / Negro ya existe');
});

// ---------- HU-05 Ingresar y ajustar stock ----------
test('HU-05 C1: ingreso de 5 sobre 2 deja 7', () => {
  assert.deepEqual(computeMovement({ type: 'entry', currentStock: 2, value: '5', reason: 'Ingreso desde el taller' }), {
    quantity: 5, stockAfter: 7, reason: 'Ingreso desde el taller',
  });
});

test('HU-05 C2: ajuste por conteo de 4 a 3 deja 3 (movimiento −1)', () => {
  const r = computeMovement({ type: 'adjustment', currentStock: 4, value: 3, reason: 'Conteo físico' });
  assert.equal(r.stockAfter, 3);
  assert.equal(r.quantity, -1);
});

test('HU-05 C3: sin motivo o con stock negativo no se aplica', () => {
  assert.throws(() => computeMovement({ type: 'adjustment', currentStock: 4, value: 3, reason: '  ' }), /Indica un motivo/);
  assert.throws(() => computeMovement({ type: 'adjustment', currentStock: 4, value: -1, reason: 'Conteo' }), /El stock no puede ser negativo/);
});

// ---------- HU-06 Registrar una venta ----------
test('HU-06 C4: sin canal muestra "Elige el canal de venta"', () => {
  assert.throws(() => validateSale({ channel: '', items: [{ variantId: 11, quantity: 1 }] }), /Elige el canal de venta/);
});

test('HU-15 C4 y validación: el celular es opcional, pero si se escribe debe ser válido', () => {
  assert.doesNotThrow(() => validateSale({ channel: 'store', items: [{ variantId: 11, quantity: 1 }], customerPhone: '' }));
  assert.equal(validatePhone('0991234567'), null);
  assert.match(validatePhone('12345'), /Celular no válido/);
});

test('normalizeItems junta líneas repetidas y descarta cantidades no válidas', () => {
  assert.deepEqual(normalizeItems([{ variantId: 11, quantity: 1 }, { variantId: 11, quantity: 2 }, { variantId: 5, quantity: 0 }]), [
    { variantId: 11, quantity: 3 },
  ]);
});

// ---------- HU-10 Evitar duplicados ----------
test('HU-10 C1: misma venta en los últimos 10 minutos se detecta con su número', () => {
  const dup = findDuplicate(sales(), { channel: 'instagram', items: [{ variantId: 11, quantity: 1 }] }, { windowMinutes: 10, now: NOW });
  assert.equal(dup?.id, 154);
});

test('HU-10 C1: fuera de la ventana, con otro canal o con otro celular no es duplicado', () => {
  const s = sales();
  assert.equal(findDuplicate(s, { channel: 'instagram', items: [{ variantId: 11, quantity: 1 }] }, { windowMinutes: 3, now: NOW }), null);
  assert.equal(findDuplicate(s, { channel: 'store', items: [{ variantId: 11, quantity: 1 }] }, { now: NOW }), null);
  assert.equal(
    findDuplicate(s, { channel: 'instagram', items: [{ variantId: 11, quantity: 1 }], customerPhone: '0990000009' }, { now: NOW }),
    null,
  );
});

// ---------- HU-12 Alertas de stock bajo ----------
test('HU-12 C1 y C2: variantes en 3 o menos, agotadas con ventas recientes primero', () => {
  const alerts = lowStockAlerts({ products: products(), sales: sales(), threshold: 3, now: NOW });
  assert.deepEqual(
    alerts.map((a) => `${a.productName} ${a.size}/${a.color}:${a.stock}${a.soldOut ? ' agotada' : ''}`),
    ['Falda short M/Negro:0 agotada', 'Vestido Amelie L/Negro:0 agotada', 'Falda short S/Beige:2', 'Vestido Amelie M/Negro:2'],
  );
  assert.ok(alerts[0].soldRecently);
  assert.ok(!alerts.some((a) => a.productName === 'Vestido Valentina'), 'las prendas desactivadas no generan alertas');
});

test('HU-12 C3 y C4: sin variantes bajo el límite no hay alertas; al reponer, la alerta desaparece', () => {
  const p = products();
  for (const prod of p) for (const v of prod.variants) v.stock = 10;
  assert.equal(lowStockAlerts({ products: p, sales: [], threshold: 3, now: NOW }).length, 0);
  const q = products();
  q[0].variants[2].stock = 4; // S/Beige repuesta sobre el límite
  assert.ok(!lowStockAlerts({ products: q, sales: [], threshold: 3, now: NOW }).some((a) => a.variantId === 13));
});

// ---------- HU-01 Perfiles ----------
test('HU-01 C1: la vendedora entra a "Registrar venta" y no abre ajustes de stock ni alertas', () => {
  const seller = { role: 'seller', active: true };
  assert.equal(homeRouteFor(seller), 'nueva-venta');
  assert.equal(canOpenRoute(seller, 'nueva-venta'), true);
  for (const route of ['movimiento', 'prenda-nueva', 'prenda-editar', 'alertas']) assert.equal(canOpenRoute(seller, route), false, route);
});

test('HU-01 C2: una clienta no abre ninguna pantalla del personal, ni escribiendo la dirección', () => {
  const customer = { role: 'customer', active: true };
  for (const route of ['inicio', 'ventas', 'nueva-venta', 'inventario', 'alertas', 'asistente', 'mas']) {
    assert.equal(canOpenRoute(customer, route), false, route);
  }
  assert.equal(homeRouteFor(customer), 'catalogo', 'HU-01 C2: la clienta entra al catálogo');
  for (const route of ['catalogo', 'carrito', 'mis-pedidos', 'cuenta']) assert.equal(canOpenRoute(customer, route), true, route);
  assert.equal(canOpenRoute({ role: 'seller', active: true }, 'mis-pedidos'), false, 'el personal no abre pantallas de clienta');
  assert.equal(canOpenRoute(null, 'catalogo'), true, 'el catálogo es público');
  assert.equal(canOpenRoute(null, 'mis-pedidos'), false);
});

test('HU-15 C3 y HU-14 C5: permisos por perfil', () => {
  assert.equal(can({ role: 'inventory', active: true }, 'sales.viewCustomer'), false);
  assert.equal(can({ role: 'seller', active: true }, 'sales.viewCustomer'), true);
  assert.equal(can({ role: 'seller', active: false }, 'assistant.use'), false, 'cuenta desactivada');
});

// ---------- Utilidades ----------
test('resúmenes por canal y más vendidos', () => {
  const week = salesSince(sales(), periodStart('week', NOW));
  const summary = summarizeSales(week);
  assert.equal(summary.count, 3);
  assert.equal(summary.total, 185);
  assert.equal(summary.byChannel.whatsapp.units, 2);
  assert.deepEqual(topSellers(week, products())[0], { name: 'Falda short', units: 3, total: 105 });
});

test('formato: dinero y escape de HTML', () => {
  assert.equal(money(1234.5), '$1.234,50');
  assert.equal(esc('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});
