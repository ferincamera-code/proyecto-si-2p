// HU-01 and HU-15 C2 in the Expo app: access rules applied before showing any screen
// (src/navigation/routes.js), the same rules the web version applied to the #/ addresses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROUTES, needsPrivacy, parsePath, resolveRoute, showsTabs, tabsFor } from '../mobile/src/navigation/routes.js';

const settings = { privacyVersion: '1.0' };
const accepted = { privacyAcceptedAt: '2026-12-01T10:00:00Z', privacyVersion: '1.0', active: true };
const admin = { id: 'a', role: 'admin', ...accepted };
const seller = { id: 's', role: 'seller', ...accepted };
const inventory = { id: 'i', role: 'inventory', ...accepted };
const customer = { id: 'c', role: 'customer', ...accepted };

test('Visitante: ve el catálogo, la prenda, el carrito y la política; lo de la clienta pide iniciar sesión y recuerda a dónde iba', () => {
  for (const name of ['catalogo', 'tienda-prenda', 'carrito', 'politica', 'registro', 'login', 'recuperar']) {
    assert.equal(resolveRoute({ name }, null, settings).name, name);
  }
  const r = resolveRoute({ name: 'pedido', param: '15' }, null, settings);
  assert.equal(r.name, 'login');
  assert.deepEqual(r.rememberReturn, { name: 'pedido', param: '15' });
  assert.equal(r.toast, 'Inicia sesión para continuar');
  assert.equal(resolveRoute({ name: 'ventas' }, null, settings).name, 'login');
  assert.equal(resolveRoute({ name: 'no-existe' }, null, settings).name, 'catalogo');
});

test('HU-01 C1: la vendedora no abre alertas, movimientos ni prendas nuevas; entra a Nueva venta', () => {
  for (const name of ['alertas', 'movimiento', 'prenda-nueva', 'prenda-editar']) {
    const r = resolveRoute({ name, param: '1' }, seller, settings);
    assert.equal(r.name, 'nueva-venta', name);
    assert.equal(r.toast, 'No tienes acceso a esa pantalla');
  }
  assert.equal(resolveRoute({ name: 'login' }, seller, settings).name, 'nueva-venta');
  assert.equal(resolveRoute({ name: 'pedidos' }, seller, settings).name, 'pedidos');
});

test('HU-01 C2: la clienta no abre pantallas del personal; sí las suyas', () => {
  for (const name of ['inventario', 'ventas', 'asistente', 'pedidos', 'inicio', 'mas']) {
    assert.equal(resolveRoute({ name }, customer, settings).name, 'catalogo', name);
  }
  for (const name of ['pedido', 'mis-pedidos', 'cuenta', 'carrito', 'politica', 'cambiar-contrasena']) {
    assert.equal(resolveRoute({ name, param: '1' }, customer, settings).name, name);
  }
});

test('La encargada de inventario no abre Pedidos ni Nueva venta (datos de clientas, HU-15 C3)', () => {
  assert.equal(resolveRoute({ name: 'pedidos' }, inventory, settings).name, 'inicio');
  assert.equal(resolveRoute({ name: 'nueva-venta' }, inventory, settings).name, 'inicio');
  assert.equal(resolveRoute({ name: 'movimiento', param: '3' }, inventory, settings).name, 'movimiento');
});

test('HU-15 C2: sin aceptar la versión vigente de la política, toda pantalla lleva a aceptarla y no hay barra', () => {
  const pending = { ...admin, privacyAcceptedAt: null };
  assert.ok(needsPrivacy(pending, settings));
  assert.equal(resolveRoute({ name: 'ventas' }, pending, settings).name, 'aceptar-politica');
  assert.equal(showsTabs('inicio', pending, settings), false);
  const old = { ...customer, privacyVersion: '0.9' };
  assert.equal(resolveRoute({ name: 'carrito' }, old, settings).name, 'aceptar-politica');
  assert.equal(needsPrivacy(admin, settings), false);
});

test('Cuenta desactivada → pantalla sin acceso', () => {
  const r = resolveRoute({ name: 'inicio' }, { ...admin, active: false }, settings);
  assert.equal(r.name, 'sin-acceso');
  assert.ok(r.inactive);
});

test('Barra inferior por perfil y botón ← de cada pantalla', () => {
  assert.deepEqual(tabsFor(admin).map((t) => t[0]), ['inicio', 'ventas', 'inventario', 'asistente', 'mas']);
  assert.deepEqual(tabsFor(customer).map((t) => t[0]), ['catalogo', 'carrito', 'asistente-clienta', 'mis-pedidos', 'cuenta']);
  assert.deepEqual(tabsFor(null).map((t) => t[0]), ['catalogo', 'carrito', 'login']);
  assert.equal(showsTabs('login', null, settings), false);
  assert.deepEqual(parsePath('prenda/3'), { name: 'prenda', param: '3' });
  for (const [name, config] of Object.entries(ROUTES)) {
    if (config.back && config.back !== 'history') assert.ok(ROUTES[parsePath(config.back).name], `${name} vuelve a una pantalla que existe`);
  }
});

test('Cada pantalla del mapa tiene su componente (src/screens/index.js)', () => {
  const index = readFileSync(new URL('../mobile/src/screens/index.js', import.meta.url), 'utf8');
  for (const name of Object.keys(ROUTES)) {
    const key = /^[a-z]+$/.test(name) ? `${name}:` : `'${name}':`;
    assert.ok(index.includes(key), `falta la pantalla ${name}`);
  }
});

test('HU-21 C6: la pestaña "Asistente" de la clienta es solo para clientas con cuenta', () => {
  assert.ok(!tabsFor(null).some((t) => t[0] === 'asistente-clienta'), 'sin sesión no aparece');
  assert.ok(!tabsFor(admin).some((t) => t[0] === 'asistente-clienta'), 'el personal no la tiene');
  const visitor = resolveRoute({ name: 'asistente-clienta' }, null, settings);
  assert.equal(visitor.name, 'login');
  assert.deepEqual(visitor.rememberReturn, { name: 'asistente-clienta', param: null });
  assert.equal(resolveRoute({ name: 'asistente-clienta' }, customer, settings).name, 'asistente-clienta');
  for (const staff of [admin, seller, inventory]) assert.notEqual(resolveRoute({ name: 'asistente-clienta' }, staff, settings).name, 'asistente-clienta');
  assert.equal(resolveRoute({ name: 'asistente' }, customer, settings).name, 'catalogo', 'la clienta no abre el asistente del personal');
});
