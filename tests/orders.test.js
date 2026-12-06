// Customer purchases: pure logic (js/core/orders.js, validate.js, settings.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addToCart, availabilityOf, cartTotals, canCancel, filterCatalog, hasOrderInProgress, isOverdue, nextStatuses,
  productAvailability, reconcileCart, setCartQuantity, validateCheckout, validateProofFile, MAX_UNITS_PER_LINE,
} from '../mobile/src/core/orders.js';
import { isValidCedula, validateCedula, validateRegistration } from '../mobile/src/core/validate.js';
import { validateSettings } from '../mobile/src/core/settings.js';

const CATALOG = [
  { id: 1, name: 'Vestido Amelie', category: 'vestido', price: 80, variants: [
    { id: 11, size: 'M', color: 'Negro', availability: 'available' }, { id: 12, size: 'L', color: 'Negro', availability: 'sold_out' }] },
  { id: 2, name: 'Falda short', category: 'falda', price: 35, variants: [
    { id: 21, size: 'M', color: 'Beige', availability: 'last_units' }, { id: 22, size: 'S', color: 'Negro', availability: 'available' }] },
  { id: 3, name: 'Vestido Valeria', category: 'vestido', price: 75, variants: [{ id: 31, size: 'M', color: 'Rojo', availability: 'sold_out' }] },
];

test('HU-07 C1: "Vestidos" + talla M muestra solo vestidos con unidades en M', () => {
  assert.deepEqual(filterCatalog(CATALOG, { category: 'vestido', size: 'M' }).map((p) => p.name), ['Vestido Amelie']);
});

test('HU-07 C2: una prenda con todo agotado aparece como "Agotada"', () => {
  assert.equal(productAvailability(CATALOG[2]), 'sold_out');
  assert.equal(productAvailability(CATALOG[1]), 'available');
});

test('HU-07 C3: sin coincidencias la lista queda vacía (la pantalla muestra "Quitar filtros")', () => {
  assert.equal(filterCatalog(CATALOG, { category: 'falda', color: 'Rojo' }).length, 0);
});

test('HU-07 C4: la clienta ve "Disponible", "Últimas unidades" (3 o menos) o "Agotado", nunca la cantidad', () => {
  assert.deepEqual([0, 1, 3, 4, 20].map(availabilityOf), ['sold_out', 'last_units', 'last_units', 'available', 'available']);
});

test('HU-08 C1 y C7: el total suma las prendas y $5 de envío; el retiro no cobra envío', () => {
  let cart = { lines: [] };
  cart = addToCart(cart, { variantId: 11, productName: 'Vestido Amelie', size: 'M', color: 'Negro', price: 80 }, 1);
  cart = addToCart(cart, { variantId: 21, productName: 'Falda short', size: 'M', color: 'Beige', price: 35 }, 2);
  assert.deepEqual(cartTotals(cart, 'shipping', 5), { subtotal: 150, shipping: 5, total: 155 });
  assert.deepEqual(cartTotals(cart, 'pickup', 5), { subtotal: 150, shipping: 0, total: 150 });
});

test('HU-08 C4: con envío y sin dirección → "Ingresa tu dirección de envío"', () => {
  const lines = [{ variantId: 11, quantity: 1 }];
  assert.throws(() => validateCheckout({ lines, delivery: 'shipping', address: '   ' }), /Ingresa tu dirección de envío/);
  assert.doesNotThrow(() => validateCheckout({ lines, delivery: 'pickup', address: '' }));
  assert.throws(() => validateCheckout({ lines: [], delivery: 'pickup' }), /carrito está vacío/);
});

test('HU-08 C3: solo imagen o PDF de hasta 5 MB', () => {
  const msg = 'Sube una imagen o PDF de hasta 5 MB';
  assert.equal(validateProofFile({ type: 'image/jpeg', size: 300_000 }), null);
  assert.equal(validateProofFile({ type: 'application/pdf', size: 5 * 1024 * 1024 }), null);
  assert.equal(validateProofFile({ type: 'application/pdf', size: 5 * 1024 * 1024 + 1 }), msg);
  assert.equal(validateProofFile({ type: 'text/plain', size: 10 }), msg);
});

test('carrito: se actualizan precios y se quitan las variantes agotadas; máximo 10 por línea', () => {
  let cart = { lines: [] };
  cart = addToCart(cart, { variantId: 11, productName: 'Vestido Amelie', size: 'M', color: 'Negro', price: 70 }, 15);
  assert.equal(cart.lines[0].quantity, MAX_UNITS_PER_LINE);
  cart = addToCart(cart, { variantId: 12, productName: 'Vestido Amelie', size: 'L', color: 'Negro', price: 80 }, 1);
  const { cart: fresh, removed } = reconcileCart(cart, CATALOG);
  assert.deepEqual(removed, ['Vestido Amelie L / Negro']);
  assert.equal(fresh.lines[0].price, 80);
  assert.equal(setCartQuantity(fresh, 11, 0).lines.length, 0);
});

test('HU-09 C3: orden Pagado → Enviado o Listo para retirar → Entregado', () => {
  assert.deepEqual(nextStatuses({ status: 'pending_payment' }), []);
  assert.deepEqual(nextStatuses({ status: 'payment_review' }), []);
  assert.deepEqual(nextStatuses({ status: 'paid', deliveryMethod: 'shipping' }), ['shipped']);
  assert.deepEqual(nextStatuses({ status: 'paid', deliveryMethod: 'pickup' }), ['ready_for_pickup']);
  assert.deepEqual(nextStatuses({ status: 'shipped' }), ['delivered']);
  assert.equal(canCancel({ status: 'shipped' }), true);
  assert.equal(canCancel({ status: 'delivered' }), false);
});

test('HU-08 C5 y HU-16 C3: plazo vencido y pedidos en curso', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  assert.equal(isOverdue({ status: 'pending_payment', paymentDueAt: '2026-12-07T11:59:00Z' }, now), true);
  assert.equal(isOverdue({ status: 'payment_review', paymentDueAt: '2026-12-07T11:59:00Z' }, now), false);
  assert.equal(hasOrderInProgress([{ status: 'delivered' }, { status: 'pending_payment' }]), false);
  assert.equal(hasOrderInProgress([{ status: 'shipped' }]), true);
});

test('HU-02 C3: cédula con 10 dígitos y dígito verificador válido', () => {
  assert.equal(isValidCedula('1203456783'), true); // ficticia, con dígito verificador correcto
  for (const bad of ['1203456789', '12034567', '9903456783', '1293456783', 'abcdefghij']) assert.equal(isValidCedula(bad), false, bad);
  assert.equal(validateCedula('1203456789'), 'Cédula no válida');
  assert.equal(validateCedula(''), null, 'HU-02 C2: es opcional');
});

test('HU-02 C1 y C5: el registro pide nombre, correo, celular, contraseña y aceptar la política', () => {
  const ok = { fullName: 'María Ejemplo', email: 'maria@demo.ec', phone: '0990000001', cedula: '', password: 'segura123', acceptedPrivacy: true };
  assert.deepEqual(validateRegistration(ok), {});
  assert.equal(validateRegistration({ ...ok, acceptedPrivacy: false }).privacy, 'Acepta la política de privacidad');
  assert.match(validateRegistration({ ...ok, phone: '12345' }).phone, /Celular no válido/);
  assert.match(validateRegistration({ ...ok, password: '123' }).password, /8 caracteres/);
});

test('ajustes de la tienda: tarifa de envío y datos de transferencia', () => {
  assert.deepEqual(validateSettings({ shippingFee: '4,50', bankName: ' Banco X ' }), { shippingFee: 4.5, bankName: 'Banco X' });
  assert.throws(() => validateSettings({ shippingFee: '-1' }), /Tarifa de envío/);
  assert.throws(() => validateSettings({ bankAccountNumber: '' }), /transferencia/);
});
