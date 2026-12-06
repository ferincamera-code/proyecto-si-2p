// Checks of the Expo project that need no phone: SDK 54 for Expo Go, the bundled photos, the privacy
// policy (same text in the app and on the web), base64 for uploads and no browser-only code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRIVACY_POLICY } from '../mobile/src/content/privacyPolicy.js';
import { base64Size, base64ToArrayBuffer } from '../mobile/src/services/base64.js';
import { buildSeed } from '../mobile/src/services/seed.js';
import { createLocalApi, DEMO_RECOVERY_CODE } from '../mobile/src/services/local.js';
import { memoryStorage } from './fixtures.js';

const root = fileURLToPath(new URL('../mobile/', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

// Versions that Expo SDK 54 sets for Expo Go (expo/packages/expo/bundledNativeModules.json, branch sdk-54).
const SDK54 = {
  expo: '~54.0.0',
  react: '19.1.0',
  'react-native': '0.81.5',
  '@react-native-async-storage/async-storage': '2.2.0',
  '@react-native-community/netinfo': '11.4.1',
  'expo-image-picker': '~17.0.11',
  'expo-status-bar': '~3.0.9',
  'react-native-safe-area-context': '~5.6.0',
  '@expo/vector-icons': '^15.0.3',
};

test('Expo SDK 54 (el de Expo Go en App Store y Google Play) y versiones compatibles', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const [name, version] of Object.entries(SDK54)) assert.equal(pkg.dependencies[name], version, name);
  const app = JSON.parse(read('app.json')).expo;
  assert.equal(app.slug, 'marielisa-app');
  assert.equal(app.android.package, 'ec.marielisa.app');
  for (const file of [app.icon, app.splash.image, app.android.adaptiveIcon.foregroundImage]) assert.ok(existsSync(join(root, file)), file);
  assert.ok(existsSync(join(root, 'App.js')), 'Snack abre App.js');
});

test('Cada foto del modo demostración está incluida en la app y es liviana', () => {
  const photos = read('src/ui/photos.js');
  const db = buildSeed(new Date(2026, 11, 6));
  const keys = [...db.products.map((p) => p.photoUrl), ...db.orders.map((o) => o.proofPath).filter(Boolean)];
  for (const url of keys) {
    assert.match(url, /^asset:/);
    assert.ok(photos.includes(`'${url.slice(6)}':`), `falta ${url} en photos.js`);
  }
  for (const [, file] of photos.matchAll(/require\('\.\.\/\.\.\/(assets\/[^']+)'\)/g)) {
    assert.ok(existsSync(join(root, file)), file);
    assert.ok(statSync(join(root, file)).size < 250 * 1024, `${file} pesa menos de 250 KB`);
  }
});

test('HU-15: la política de la app es el mismo texto publicado en web/privacidad.html', () => {
  const html = readFileSync(join(root, '../web/privacidad.html'), 'utf8');
  const article = html.slice(html.indexOf('<article'), html.indexOf('</article>'));
  const decode = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const fromHtml = [...article.matchAll(/<(p|h2|li)[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => decode(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim());
  const fromApp = PRIVACY_POLICY.map((b) => b.parts.map((p) => p.text).join('').replace(/\s+/g, ' ').trim());
  assert.deepEqual(fromApp, fromHtml);
  const all = fromApp.join(' ');
  for (const s of ['Qué datos guardamos', 'Para qué', 'Quién los ve', 'Cuánto tiempo', 'Eliminar mi cuenta', 'Generado por IA']) assert.ok(all.includes(s), s);
});

test('base64 → bytes para subir fotos a Supabase Storage', () => {
  const text = 'Comprobante de transferencia ✓';
  const b64 = Buffer.from(text).toString('base64');
  assert.equal(Buffer.from(base64ToArrayBuffer(b64)).toString(), text);
  assert.equal(Buffer.from(base64ToArrayBuffer(`data:image/png;base64,${b64}`)).toString(), text);
  assert.equal(base64Size(b64), Buffer.byteLength(text));
  assert.equal(base64Size(''), 0);
});

test('HU-01 C4 en modo demostración: el código 123456 cambia la contraseña; otro código no', async () => {
  const api = createLocalApi({ storage: memoryStorage(), delayMs: 0 });
  await api.init();
  await assert.rejects(api.resetPasswordWithCode('vendedora@demo.ec', '000000', 'nueva1234'), /código no es válido/);
  assert.equal(DEMO_RECOVERY_CODE, '123456');
  const user = await api.resetPasswordWithCode('vendedora@demo.ec', DEMO_RECOVERY_CODE, 'nueva1234');
  assert.equal(user.email, 'vendedora@demo.ec');
  await api.logout();
  await assert.rejects(api.login('vendedora@demo.ec', 'demo1234'));
  await api.login('vendedora@demo.ec', 'nueva1234');
});

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
}

test('Sin código solo de navegador en la app (no existen en un teléfono) y sin la clave de Gemini', () => {
  const files = [join(root, 'App.js'), ...walk(join(root, 'src'))].filter((f) => f.endsWith('.js'));
  const forbidden = [/\bdocument\./, /\bwindow\./, /\blocalStorage\b(?!\s*;)/, /\bsessionStorage\b/, /\binnerHTML\b/, /\bnavigator\.onLine/, /<div\b/, /<span\b/, /\bonClick=/, /GEMINI_API_KEY|AIza[0-9A-Za-z_-]{20,}/];
  for (const file of files) {
    const code = read(file.slice(root.length)).split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l) && !l.includes('globalThis.localStorage')).join('\n');
    for (const re of forbidden) assert.ok(!re.test(code), `${file.slice(root.length)}: ${re}`);
  }
});
