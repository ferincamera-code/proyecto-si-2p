// HU-21 (asistente de la clienta), H2 (bloqueo de intentos) and H4 (contacto): pure logic and demo mode.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerCustomerByRules,
  buildCustomerContext,
  CONTACT_URL,
  customerAvailability,
  isNoInfoAnswer,
  NO_INFO,
} from '../mobile/src/core/customerAssistant.js';
import {
  LOGIN_LOCK_MESSAGE,
  LOGIN_LOCK_MS,
  lockRemaining,
  readGuard,
  registerFailure,
  registerSuccess,
} from '../mobile/src/core/loginGuard.js';
import { createLocalApi } from '../mobile/src/services/local.js';
import { memoryStorage } from './fixtures.js';

function setup() {
  const storage = memoryStorage();
  const api = createLocalApi({ storage, delayMs: 0, isOnline: () => true });
  return { api, storage };
}

/** The context that the app builds for the customer who is signed in (as in CustomerAssistantScreen). */
async function contextFor(api, email) {
  const user = await api.login(email, 'demo1234');
  const [catalog, storeInfo, orders] = await Promise.all([api.getCatalog(), api.getStoreInfo(), api.listMyOrders()]);
  return { user, context: buildCustomerContext({ catalog, storeInfo, orders, customerId: user.id }) };
}

/** Every number written in the text, to look for exact quantities. */
const numbersIn = (text) => (String(text).match(/\d+/g) || []).map(Number);

test('HU-21 C9: el contexto de la clienta no tiene cantidades exactas de stock', async () => {
  const { api } = setup();
  await api.init();
  const { context } = await contextFor(api, 'clienta@demo.ec');
  assert.deepEqual(Object.keys(context).sort(), ['catalogo', 'mis_pedidos', 'reglas_de_compra', 'tienda']);
  assert.ok(context.catalogo.length > 0);
  for (const p of context.catalogo) {
    assert.deepEqual(Object.keys(p).sort(), ['categoria', 'precio_usd', 'prenda', 'tallas_y_colores']);
    for (const v of p.tallas_y_colores) {
      assert.deepEqual(Object.keys(v).sort(), ['color', 'disponibilidad', 'talla'], `${p.prenda}: solo talla, color y disponibilidad`);
      assert.ok(['Disponible', 'Agotada'].includes(v.disponibilidad));
    }
  }
  const json = JSON.stringify(context);
  assert.doesNotMatch(json, /"stock|Últimas|last_units|available|sold_out/);
  assert.ok(json.includes('"Agotada"'), 'el catálogo de demostración tiene variantes agotadas');
  // "Últimas unidades" también se muestra como "Disponible": insinúa una cantidad.
  assert.equal(customerAvailability('last_units'), 'Disponible');
  assert.equal(customerAvailability('sold_out'), 'Agotada');
});

test('HU-21 C4 y C9: el contexto solo lleva los pedidos de la clienta que pregunta, sin datos personales de nadie', async () => {
  const { api } = setup();
  await api.init();
  const other = await contextFor(api, 'clienta2@demo.ec');
  await api.logout();
  const { user, context } = await contextFor(api, 'clienta@demo.ec');
  const mine = (await api.listMyOrders()).map((o) => o.id);
  assert.equal(context.mis_pedidos.length, mine.length);
  assert.deepEqual(context.mis_pedidos.map((o) => o.numero), mine.map((id) => '#' + String(id).padStart(4, '0')));
  for (const o of context.mis_pedidos) {
    assert.ok(o.numero && o.estado && o.entrega && Number.isFinite(o.total_usd) && Array.isArray(o.prendas));
  }
  const otherNumbers = other.context.mis_pedidos.map((o) => o.numero);
  assert.ok(otherNumbers.length > 0);
  const json = JSON.stringify(context);
  for (const n of otherNumbers) assert.ok(!json.includes(n), `no incluye el pedido ${n} de otra clienta`);
  for (const secret of ['Daniela', '0990000020', 'Quevedo', 'clienta2@', 'María', '0990000010', '1203456783', 'Av. Ejemplo', 'clienta@', user.id]) {
    assert.ok(!json.includes(secret), `no incluye "${secret}"`);
  }
  // Aunque por error llegara un pedido ajeno, se descarta (defensa en profundidad).
  const foreign = { id: 99, customerId: 'u-customer2', status: 'paid', deliveryMethod: 'pickup', total: 10, items: [] };
  const filtered = buildCustomerContext({ catalog: [], storeInfo: {}, orders: [foreign], customerId: user.id });
  assert.equal(filtered.mis_pedidos.length, 0);
});

test('HU-21 C1: agotada en M, sin decir cuántas quedan, y sugiere la talla disponible', async () => {
  const { api } = setup();
  await api.init();
  const { context } = await contextFor(api, 'clienta@demo.ec');
  const answer = answerCustomerByRules('¿Hay Date Night Dress en talla M?', context);
  assert.match(answer.text, /Date Night Dress/);
  assert.match(answer.text, /agotada en M/);
  assert.match(answer.text, /Hay en talla S|disponible en S/);
  assert.ok(!answer.unknown);
  const many = answerCustomerByRules('¿Cuántas Amelie Dress quedan en talla M?', context);
  assert.match(many.text, /No te puedo decir la cantidad exacta/);
  assert.deepEqual(numbersIn(many.text.replace(/\$\d+,\d+/g, '')), [], 'no aparece ninguna cantidad');
});

test('HU-21 C2: recomienda solo prendas disponibles en la talla pedida', async () => {
  const { api } = setup();
  await api.init();
  const { context } = await contextFor(api, 'clienta@demo.ec');
  const answer = answerCustomerByRules('¿Qué me recomiendas en talla S?', context);
  assert.match(answer.text, /Te recomiendo en talla S/);
  const named = context.catalogo.filter((p) => answer.text.includes(p.prenda));
  assert.ok(named.length >= 1);
  for (const p of named) assert.ok(p.tallas_y_colores.some((v) => v.talla === 'S' && v.disponibilidad === 'Disponible'), p.prenda);
});

test('HU-21 C3: cómo pagar y cómo recibir el pedido, con las reglas de la app', async () => {
  const context = buildCustomerContext({ catalog: [], storeInfo: { shippingFee: 5, orderPaymentHours: 48 }, orders: [] });
  const pay = answerCustomerByRules('¿Cómo pago mi pedido?', context).text;
  assert.match(pay, /transferencia/);
  assert.match(pay, /comprobante/);
  assert.match(pay, /48 horas/);
  const ship = answerCustomerByRules('¿Puedo retirar en la tienda?', context).text;
  assert.match(ship, /\$5,00/);
  assert.match(ship, /retiro en tienda sin costo/i);
});

test('HU-21 C4: "¿Cómo va mi pedido?" responde con sus pedidos (número, estado, prendas y total)', async () => {
  const { api } = setup();
  await api.init();
  const { context } = await contextFor(api, 'clienta@demo.ec');
  const answer = answerCustomerByRules('¿Cómo va mi pedido?', context).text;
  const first = context.mis_pedidos[0];
  assert.ok(answer.includes(`Pedido ${first.numero}: ${first.estado}`), answer);
  assert.match(answer, /total \$/);
  const rejected = context.mis_pedidos.find((o) => o.motivo_rechazo);
  assert.ok(answerCustomerByRules(`¿Qué pasó con el pedido ${rejected.numero}?`, context).text.includes(rejected.motivo_rechazo));
  const empty = buildCustomerContext({ catalog: [], storeInfo: {}, orders: [] });
  assert.match(answerCustomerByRules('¿Cómo va mi pedido?', empty).text, /Aún no tienes pedidos/);
});

test('HU-21 C5: si no sabe (horarios, otras clientas), dice "No tengo esa información" y no inventa', async () => {
  const { api } = setup();
  await api.init();
  const { context } = await contextFor(api, 'clienta@demo.ec');
  for (const q of ['¿A qué hora abren?', '¿Qué compraron otras clientas?', '¿Cuánto vendió la tienda este mes?', '¿Hacen tatuajes?']) {
    const answer = answerCustomerByRules(q, context);
    assert.ok(answer.unknown, q);
    assert.ok(answer.text.startsWith(NO_INFO), q);
    assert.match(answer.text, /Contactar a Marielisa/);
    assert.ok(isNoInfoAnswer(answer.text));
  }
  assert.equal(isNoInfoAnswer('Sí, hay talla S.'), false);
  assert.equal(CONTACT_URL, 'https://instagram.com/marielisa.ec'); // H4
});

test('HU-21 C6 y C7 (demostración): solo una clienta usa su asistente, con 10 preguntas al día; nunca el del personal', async () => {
  const { api } = setup();
  await api.init();
  await api.login('clienta@demo.ec', 'demo1234');
  assert.equal((await api.getStoreInfo()).customerAiDailyLimit, 10);
  await assert.rejects(api.askAssistant('¿Cuánto stock hay?', {}), { code: 'forbidden' });
  for (let i = 0; i < 10; i += 1) await assert.rejects(api.askCustomerAssistant('hola'), { code: 'ai_unavailable', demo: true });
  assert.equal(await api.getAiUsageToday(), 10);
  await assert.rejects(api.askCustomerAssistant('hola'), { code: 'ai_limit', message: 'Llegaste al límite de consultas de hoy' });
  await api.logout();
  await api.login('vendedora@demo.ec', 'demo1234');
  await assert.rejects(api.askCustomerAssistant('hola'), { code: 'forbidden' });
  await api.logout();
  await assert.rejects(api.askCustomerAssistant('hola'), { code: 'auth' });
});

test('H2: 5 contraseñas incorrectas seguidas bloquean "Ingresar" 60 s; entrar bien reinicia el contador', () => {
  const storage = memoryStorage();
  const t0 = 1_000_000;
  for (let i = 1; i <= 4; i += 1) assert.equal(lockRemaining(registerFailure(storage, t0 + i), t0 + i), 0, `intento ${i}`);
  const locked = registerFailure(storage, t0 + 5);
  assert.equal(lockRemaining(locked, t0 + 5), LOGIN_LOCK_MS);
  assert.equal(LOGIN_LOCK_MESSAGE, 'Demasiados intentos. Espera 1 minuto.');
  assert.equal(lockRemaining(readGuard(storage), t0 + 30_000), LOGIN_LOCK_MS - 30_000 + 5, 'el bloqueo sigue al cerrar y abrir la app');
  assert.equal(lockRemaining(registerFailure(storage, t0 + 40_000), t0 + 40_000) > 0, true, 'durante el bloqueo no cuenta más');
  assert.equal(lockRemaining(readGuard(storage), t0 + 5 + LOGIN_LOCK_MS), 0, 'al minuto se desbloquea');
  for (let i = 1; i <= 3; i += 1) registerFailure(storage, t0 + LOGIN_LOCK_MS + 100 + i);
  registerSuccess(storage);
  assert.deepEqual(readGuard(storage), { failures: 0, lockedUntil: 0 });
  for (let i = 1; i <= 4; i += 1) registerFailure(storage, t0 + LOGIN_LOCK_MS + 200 + i);
  assert.equal(lockRemaining(readGuard(storage), t0 + LOGIN_LOCK_MS + 300), 0, 'después de entrar bien, 4 errores no bloquean');
  storage.setItem('marielisa-login-guard', '{roto');
  assert.deepEqual(readGuard(storage), { failures: 0, lockedUntil: 0 });
});
