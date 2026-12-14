// Supabase service (src/services/cloud.js) with a fake Supabase client: checks what is sent to the
// server functions and how answers and errors are shown to the user.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudApi } from '../mobile/src/services/cloud.js';

function fakeClient(script = {}) {
  const calls = [];
  const query = (table) => {
    const q = {
      table,
      filters: [],
      select() { return q; }, order() { return q; }, limit() { return q; },
      eq(col, val) { q.filters.push(['eq', col, val]); return q; },
      gte(col, val) { q.filters.push(['gte', col, val]); return q; },
      update() { return q; },
      maybeSingle() { return q; },
      then(resolve, reject) { calls.push({ table, filters: q.filters }); return Promise.resolve(script.tables?.[table] ?? { data: [], error: null }).then(resolve, reject); },
    };
    return q;
  };
  const client = {
    calls,
    from: query,
    rpc: async (name, args) => {
      calls.push({ rpc: name, args });
      const r = script.rpc?.[name];
      return typeof r === 'function' ? r(args) : r ?? { data: null, error: null };
    },
    auth: {
      onAuthStateChange: () => ({ data: { subscription: {} } }),
      getSession: async () => ({ data: { session: script.session ?? { user: { id: 'u-1', email: 'a@b.ec' } } } }),
      signInWithPassword: async () => script.signIn ?? { error: null },
      signOut: async () => ({}),
      signUp: async (args) => { calls.push({ signUp: args }); return script.signUp ?? { data: { user: { identities: [{}] }, session: null }, error: null }; },
      resetPasswordForEmail: async (email, opts) => { calls.push({ reset: { email, opts } }); return { data: {}, error: null }; },
      verifyOtp: async (args) => { calls.push({ verifyOtp: args }); return script.verifyOtp ?? { data: {}, error: null }; },
      updateUser: async (args) => { calls.push({ updateUser: args }); return { data: {}, error: null }; },
    },
    functions: { invoke: script.invoke ?? (async () => ({ data: { text: 'ok' }, error: null })) },
    storage: {
      from: (bucket) => ({
        getPublicUrl: (p) => ({ data: { publicUrl: `https://cdn.test/${p}` } }),
        upload: async (path, body, opts) => { calls.push({ upload: { bucket, path, opts, body } }); return { data: { path }, error: null }; },
      }),
    },
  };
  return client;
}

async function api(script, opts = {}) {
  const client = fakeClient(script);
  const instance = createCloudApi(
    { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'public' },
    { loadLibrary: async () => ({ createClient: () => client }), ...opts },
  );
  await instance.init();
  return { instance, client };
}

test('sin URL ni clave de Supabase la app explica qué configurar', async () => {
  const instance = createCloudApi({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '' });
  await assert.rejects(instance.init(), /Falta configurar SUPABASE_URL/);
});

test('HU-01 C3: credenciales incorrectas → mensaje genérico', async () => {
  const { instance } = await api({ signIn: { error: { message: 'Invalid login credentials' } } });
  await assert.rejects(instance.login('a@b.ec', 'x'), { message: 'Correo o contraseña incorrectos' });
});

test('HU-06 y HU-10: register_sale recibe canal, prendas, celular e id del intento; el duplicado vuelve con su número', async () => {
  const { instance, client } = await api({ rpc: { register_sale: { data: { status: 'duplicate', duplicate_of: 154 }, error: null } } });
  const r = await instance.registerSale({ channel: 'instagram', items: [{ variantId: 11, quantity: 1 }], customerPhone: '0990000001', clientRequestId: 'req-1' });
  assert.deepEqual(r, { status: 'duplicate', duplicateOf: 154 });
  const call = client.calls.find((c) => c.rpc === 'register_sale');
  assert.deepEqual(call.args, {
    p_channel: 'instagram', p_items: [{ variant_id: 11, quantity: 1 }], p_customer_name: null,
    p_customer_phone: '0990000001', p_client_request_id: 'req-1', p_force_duplicate: false,
  });
  assert.ok(!('p_total' in call.args) && !('unit_price' in call.args.p_items[0]), 'el celular no envía precios');
});

test('HU-06 C3: el error del servidor "Ya no hay stock de …" llega tal cual, con código no_stock', async () => {
  const { instance } = await api({ rpc: { register_sale: { data: null, error: { code: 'P0001', message: 'Ya no hay stock de Falda short M / Beige' } } } });
  await assert.rejects(instance.registerSale({ channel: 'store', items: [{ variantId: 1, quantity: 1 }], clientRequestId: 'r' }), {
    code: 'no_stock', message: 'Ya no hay stock de Falda short M / Beige',
  });
});

test('HU-11 C2: un fallo de red se muestra como "Sin conexión. No se guardó; intenta de nuevo"', async () => {
  const { instance } = await api({ rpc: { adjust_stock: () => Promise.reject(new TypeError('Failed to fetch')) } });
  await assert.rejects(instance.adjustStock({ variantId: 1, type: 'entry', value: 1, reason: 'x' }), {
    code: 'offline', message: 'Sin conexión. No se guardó; intenta de nuevo',
  });
});

test('HU-15 C3: si RLS no devuelve datos de clienta, la venta queda sin clienta', async () => {
  const { instance } = await api({
    rpc: { staff_directory: { data: [{ id: 'u1', full_name: 'Ana Pérez' }], error: null } },
    tables: {
      sales: {
        data: [{ id: 7, channel: 'store', total: '35.00', created_at: '2026-12-05T15:00:00Z', seller_id: 'u1', duplicate_confirmed: false,
          sale_items: [{ variant_id: 11, quantity: 1, unit_price: '35.00' }], sale_customers: null }],
        error: null,
      },
    },
  });
  const [sale] = await instance.listSales({ since: new Date('2026-12-01') });
  assert.equal(sale.customer, null);
  assert.equal(sale.total, 35);
  assert.equal(sale.sellerName, 'Ana Pérez');
  assert.deepEqual(sale.items, [{ variantId: 11, quantity: 1, unitPrice: 35 }]);
});

test('HU-14 C6 y C4: 429 → límite diario; sin respuesta en el plazo → respuesta sin IA', async () => {
  const limited = await api({ invoke: async () => ({ data: null, error: { context: { status: 429 } } }) });
  await assert.rejects(limited.instance.askAssistant('¿Qué se agotó?', {}), { code: 'ai_limit' });
  const slow = await api({ invoke: () => new Promise(() => {}) }, { aiTimeoutMs: 30 });
  await assert.rejects(slow.instance.askAssistant('¿Qué se agotó?', {}), {
    code: 'ai_unavailable', message: 'El asistente no está disponible; respuesta calculada sin IA',
  });
  const ok = await api({ invoke: async () => ({ data: { text: 'Quedan 4.' }, error: null }) });
  assert.deepEqual(await ok.instance.askAssistant('x', {}), { text: 'Quedan 4.', ai: true });
});

const REG = { fullName: 'María Ejemplo', email: 'maria@demo.ec', phone: '0990000001', cedula: '', password: 'segura123', acceptedPrivacy: true, privacyVersion: '1.0' };

test('HU-02: el registro envía celular, cédula y versión de la política; correo repetido → mensaje de HU-02 C4', async () => {
  const dup = await api({ signUp: { data: { user: { identities: [] }, session: null }, error: null } });
  await assert.rejects(dup.instance.register(REG), { message: 'Este correo ya tiene una cuenta. Inicia sesión' });
  const meta = dup.client.calls.find((c) => c.signUp).signUp.options.data;
  assert.deepEqual(meta, { full_name: 'María Ejemplo', phone: '0990000001', cedula: null, privacy_version: '1.0' });
  const taken = await api({ signUp: { data: {}, error: { message: 'User already registered' } } });
  await assert.rejects(taken.instance.register(REG), { message: 'Este correo ya tiene una cuenta. Inicia sesión' });
});

test('HU-08: place_order recibe prendas, entrega, dirección e id del intento, sin precios', async () => {
  const { instance, client } = await api({ rpc: { place_order: { data: { order_id: 12, total: '85.00', payment_due_at: '2026-12-07T17:00:00Z' }, error: null } } });
  const r = await instance.placeOrder({ items: [{ variantId: 11, quantity: 1 }], delivery: 'shipping', address: 'Calle 1', clientRequestId: 'req-9' });
  assert.equal(r.orderId, 12);
  assert.equal(r.total, 85);
  assert.deepEqual(client.calls.find((c) => c.rpc === 'place_order').args, {
    p_items: [{ variant_id: 11, quantity: 1 }], p_delivery: 'shipping', p_address: 'Calle 1', p_client_request_id: 'req-9',
  });
});

test('HU-08 C2 y C3: el comprobante va a la carpeta privada de la clienta; un archivo no válido no se sube', async () => {
  const { instance, client } = await api({ rpc: { submit_payment_proof: { data: null, error: null } } });
  await assert.rejects(instance.uploadPaymentProof(12, { type: 'text/plain', size: 10 }), { message: 'Sube una imagen o PDF de hasta 5 MB' });
  assert.equal(client.calls.filter((c) => c.upload).length, 0);
  await instance.uploadPaymentProof(12, { blob: {}, type: 'application/pdf', size: 2000, name: 'c.pdf' });
  const up = client.calls.find((c) => c.upload).upload;
  assert.equal(up.bucket, 'payment-proofs');
  assert.match(up.path, /^u-1\/12\/.+\.pdf$/);
  assert.equal(client.calls.find((c) => c.rpc === 'submit_payment_proof').args.p_path, up.path);
});

test('React Native: la foto del comprobante llega en base64 y se sube como bytes (ArrayBuffer)', async () => {
  const { instance, client } = await api({ rpc: { submit_payment_proof: { data: null, error: null } } });
  await instance.uploadPaymentProof(12, { base64: 'aG9sYQ==', uri: 'file:///c.jpg', type: 'image/jpeg', size: 4, name: 'c.jpg' });
  const up = client.calls.find((c) => c.upload).upload;
  assert.ok(up.body instanceof ArrayBuffer);
  assert.equal(new TextDecoder().decode(up.body), 'hola');
  assert.match(up.path, /^u-1\/12\/.+\.jpg$/);
  assert.equal(up.opts.contentType, 'image/jpeg');
});

test('HU-01 C4 (Expo): recuperar con código de 6 dígitos; sin enlace web y con mensaje claro si el código falla', async () => {
  const { instance, client } = await api({});
  await instance.requestPasswordReset(' clienta@demo.ec ');
  const reset = client.calls.find((c) => c.reset).reset;
  assert.equal(reset.email, 'clienta@demo.ec');
  assert.equal(reset.opts, undefined, 'no envía redirectTo (Expo Go no abre el enlace)');
  await instance.resetPasswordWithCode('clienta@demo.ec', '123456', 'nueva1234');
  assert.deepEqual(client.calls.find((c) => c.verifyOtp).verifyOtp, { email: 'clienta@demo.ec', token: '123456', type: 'recovery' });
  assert.deepEqual(client.calls.find((c) => c.updateUser).updateUser, { password: 'nueva1234' });
  const bad = await api({ verifyOtp: { data: {}, error: { message: 'Token has expired or is invalid' } } });
  await assert.rejects(bad.instance.resetPasswordWithCode('clienta@demo.ec', '000000', 'nueva1234'), { code: 'validation', message: /código no es válido/ });
  assert.equal(bad.client.calls.filter((c) => c.updateUser).length, 0);
});

test('HU-11 (Expo): sin conexión según NetInfo no se intenta guardar', async () => {
  const { instance, client } = await api({}, { isOnline: () => false });
  await assert.rejects(instance.registerSale({ channel: 'store', items: [{ variantId: 1, quantity: 1 }], clientRequestId: 'r' }), { code: 'offline' });
  assert.equal(client.calls.filter((c) => c.rpc).length, 0);
});

test('React Native: un "Network request failed" de fetch se muestra como sin conexión', async () => {
  const { instance } = await api({ rpc: { adjust_stock: () => Promise.reject(new Error('Network request failed')) } });
  await assert.rejects(instance.adjustStock({ variantId: 1, type: 'entry', value: 1, reason: 'x' }), { code: 'offline' });
});

test('La sesión se guarda con AsyncStorage y se renueva solo con la app en pantalla', async () => {
  let options;
  const listeners = [];
  const client = fakeClient({});
  client.auth.startAutoRefresh = () => client.calls.push({ auto: 'start' });
  client.auth.stopAutoRefresh = () => client.calls.push({ auto: 'stop' });
  const storage = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
  const instance = createCloudApi(
    { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'public' },
    {
      loadLibrary: async () => ({ createClient: (_u, _k, o) => ((options = o), client) }),
      authStorage: storage,
      appState: { addEventListener: (_e, fn) => listeners.push(fn) },
    },
  );
  await instance.init();
  assert.equal(options.auth.storage, storage);
  assert.equal(options.auth.detectSessionInUrl, false);
  listeners[0]('background');
  listeners[0]('active');
  assert.deepEqual(client.calls.filter((c) => c.auto).map((c) => c.auto), ['stop', 'start']);
});

test('HU-21 C6 y C9: el asistente de la clienta solo envía la pregunta (ni contexto ni modo)', async () => {
  let sent;
  const { instance } = await api({
    invoke: async (name, opts) => {
      sent = { name, body: opts.body };
      return { data: { text: 'No tengo esa información.', unknown: true, mode: 'customer' }, error: null };
    },
  });
  const answer = await instance.askCustomerAssistant('¿A qué hora abren?');
  assert.deepEqual(sent, { name: 'assistant', body: { question: '¿A qué hora abren?' } });
  assert.deepEqual(answer, { text: 'No tengo esa información.', ai: true, unknown: true });
});

test('HU-21: la clienta lee su límite diario en los datos de la tienda', async () => {
  const { instance } = await api({ rpc: { store_info: { data: { shipping_fee: 5, order_payment_hours: 48, privacy_version: '1.1', customer_ai_daily_limit: 10 }, error: null } } });
  const info = await instance.getStoreInfo();
  assert.equal(info.customerAiDailyLimit, 10);
  assert.equal(info.privacyVersion, '1.1');
});
