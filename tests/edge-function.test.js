// HU-14 and HU-21: tests of the Edge Function supabase/functions/assistant/index.ts with Supabase and Gemini mocked.
// Node runs the TypeScript file directly (type stripping, Node 22.18+ or --experimental-strip-types).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '../supabase/functions/assistant/index.ts'), 'utf8').replace(
  "import { createClient } from 'npm:@supabase/supabase-js@2';",
  'const { createClient } = (globalThis as any).__mockSupabase;',
);

const mock = { user: { id: 'u1' }, quota: { allowed: true, used: 1, limit: 30 }, quotaError: null, gemini: null, geminiStatus: 200, lastGeminiRequest: null,
  customerContext: null, contextError: null, rpcCalls: [] };
const FAKE_KEY = ['fake', 'gemini', 'value'].join('-'); // not a real key
const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'public-anon', GEMINI_API_KEY: FAKE_KEY };
globalThis.Deno = { env: { get: (k) => env[k] }, serve: (handler) => (globalThis.__handler = handler) };
globalThis.__mockSupabase = {
  createClient: () => ({
    auth: { getUser: async () => (mock.user ? { data: { user: mock.user }, error: null } : { data: null, error: { message: 'bad jwt' } }) },
    rpc: async (name) => {
      mock.rpcCalls.push(name);
      if (name === 'customer_assistant_context') return { data: mock.contextError ? null : mock.customerContext, error: mock.contextError };
      return mock.quotaError ? { data: null, error: mock.quotaError } : { data: mock.quota, error: null };
    },
  }),
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  mock.lastGeminiRequest = { url: String(url), init, body: JSON.parse(init.body) };
  return new Response(JSON.stringify(mock.gemini), { status: mock.geminiStatus });
};

const dir = mkdtempSync(join(tmpdir(), 'edge-'));
const file = join(dir, 'assistant.ts');
writeFileSync(file, source);
await import(pathToFileURL(file).href);
const handler = globalThis.__handler;

const CONTEXT = { stock: [{ prenda: 'Falda short', variantes: [{ talla: 'M', color: 'Beige', stock: 4 }] }], ventas: {} };
function call(body = { question: '¿Cuántas faldas short quedan en talla M?', context: CONTEXT }, auth = 'Bearer user-jwt') {
  return handler(new Request('https://fn.local/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
    body: JSON.stringify(body),
  }));
}
function reset() {
  Object.assign(mock, { user: { id: 'u1' }, quota: { allowed: true, used: 1, limit: 30 }, quotaError: null, geminiStatus: 200,
    customerContext: null, contextError: null, rpcCalls: [], lastGeminiRequest: null,
    gemini: { candidates: [{ content: { parts: [{ text: 'Quedan 4 unidades de Falda short en talla M (Beige 4).' }] } }] } });
}

test('HU-14 C1: responde con el texto de Gemini y la clave no sale de la función', async () => {
  reset();
  const res = await call();
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.match(data.text, /Quedan 4/);
  assert.equal(data.generatedByAI, true);
  assert.ok(!JSON.stringify(data).includes(FAKE_KEY));
  const req = mock.lastGeminiRequest;
  assert.match(req.url, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-flash-lite-latest:generateContent$/);
  assert.equal(req.init.headers['x-goog-api-key'], FAKE_KEY);
  assert.ok(req.body.systemInstruction.parts[0].text.includes('SOLO los datos del CONTEXTO'));
  assert.ok(req.body.contents[0].parts[0].text.includes('"Falda short"'));
  assert.equal(req.body.generationConfig.temperature, undefined, 'no se envía temperature');
});

test('HU-14 C5: sin sesión → 401; sin perfil del personal → 403', async () => {
  reset();
  assert.equal((await call(undefined, null)).status, 401);
  mock.user = null;
  assert.equal((await call()).status, 401);
  reset();
  mock.quotaError = { code: '42501', message: 'No tienes acceso al asistente' };
  assert.equal((await call()).status, 403);
});

test('HU-14 C6: con el límite diario alcanzado responde 429 y no llama a Gemini', async () => {
  reset();
  mock.quota = { allowed: false, used: 30, limit: 30 };
  mock.lastGeminiRequest = null;
  const res = await call();
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, 'Llegaste al límite de consultas de hoy');
  assert.equal(mock.lastGeminiRequest, null);
});

test('HU-14 C4: si Gemini falla o no devuelve texto, la función responde error (la app usa reglas)', async () => {
  reset();
  mock.geminiStatus = 500;
  assert.equal((await call()).status, 502);
  reset();
  mock.gemini = { candidates: [{ content: { parts: [{ text: 'pensando…', thought: true }] } }] };
  assert.equal((await call()).status, 502);
});

test('valida la pregunta y el contexto (tamaño máximo)', async () => {
  reset();
  assert.equal((await call({ question: '', context: CONTEXT })).status, 400);
  assert.equal((await call({ question: 'x'.repeat(501), context: CONTEXT })).status, 400);
  assert.equal((await call({ question: 'hola', context: { big: 'x'.repeat(61000) } })).status, 400);
});

// HU-21: what the database returns for the customer who asks (customer_assistant_context).
const SERVER_CUSTOMER_CONTEXT = {
  tienda: { nombre: 'Marielisa Taller de Modas' },
  reglas_de_compra: { pago: 'Solo por transferencia bancaria.', tarifa_envio_usd: 5 },
  catalogo: [{ prenda: 'Date Night Dress', precio_usd: 48, tallas_y_colores: [{ talla: 'M', color: 'Azul marino', disponibilidad: 'Agotada' }] }],
  mis_pedidos: [{ numero: '#0015', estado: 'Pago por verificar', total_usd: 101, prendas: [] }],
};
function customer(answer = 'En talla M está agotada; hay talla S.') {
  reset();
  mock.quota = { allowed: true, used: 1, limit: 10, mode: 'customer' };
  mock.customerContext = SERVER_CUSTOMER_CONTEXT;
  mock.gemini = { candidates: [{ content: { parts: [{ text: answer }] } }] };
}

test('HU-21 C6 y C9: una clienta no obtiene el modo del personal aunque lo pida, y su contexto lo arma el servidor', async () => {
  customer();
  const res = await call({ question: '¿Hay Date Night Dress en M?', mode: 'staff', context: CONTEXT });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.mode, 'customer');
  assert.deepEqual(mock.rpcCalls, ['consume_ai_quota', 'customer_assistant_context']);
  const req = mock.lastGeminiRequest.body;
  const system = req.systemInstruction.parts[0].text;
  const prompt = req.contents[0].parts[0].text;
  assert.match(system, /asistente de compras/);
  assert.doesNotMatch(system, /asistente interno del personal/);
  assert.ok(prompt.includes('"Date Night Dress"') && prompt.includes('#0015'), 'usa el contexto del servidor');
  assert.ok(!prompt.includes('Falda short') && !prompt.includes('"stock"'), 'ignora el contexto (con stock) que mandó el teléfono');
});

test('HU-21: el personal sigue usando su contexto y su modo', async () => {
  reset();
  const res = await call({ question: 'hola', mode: 'customer', context: CONTEXT });
  assert.equal((await res.json()).mode, 'staff');
  assert.deepEqual(mock.rpcCalls, ['consume_ai_quota']);
  assert.match(mock.lastGeminiRequest.body.systemInstruction.parts[0].text, /asistente interno del personal/);
});

test('HU-21 C5: si no sabe, responde "No tengo esa información" y la app muestra el contacto', async () => {
  customer('No tengo esa información sobre los horarios. Toca "Contactar a Marielisa".');
  const data = await (await call({ question: '¿A qué hora abren?' })).json();
  assert.equal(data.unknown, true);
  assert.match(mock.lastGeminiRequest.body.systemInstruction.parts[0].text, /empieza exactamente con "No tengo esa información"/);
  customer();
  assert.equal((await (await call({ question: '¿Hay talla M?' })).json()).unknown, false);
});

test('HU-21 C7: con el límite de la clienta alcanzado responde 429 sin armar contexto ni llamar a Gemini', async () => {
  customer();
  mock.quota = { allowed: false, used: 10, limit: 10, mode: 'customer' };
  assert.equal((await call({ question: 'hola' })).status, 429);
  assert.deepEqual(mock.rpcCalls, ['consume_ai_quota']);
  assert.equal(mock.lastGeminiRequest, null);
});

test('HU-21: si el servidor no puede armar el contexto de la clienta, no llama a Gemini', async () => {
  customer();
  mock.contextError = { code: '42501', message: 'El asistente de la clienta es solo para clientas' };
  assert.equal((await call({ question: 'hola' })).status, 500);
  assert.equal(mock.lastGeminiRequest, null);
});

test.after(() => {
  globalThis.fetch = realFetch;
});
