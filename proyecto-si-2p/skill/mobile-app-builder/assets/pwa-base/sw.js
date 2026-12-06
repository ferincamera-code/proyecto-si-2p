// Service worker básico: guarda en caché la "carcasa" de la app para abrir sin conexión.
// Las llamadas a la API (Supabase, IA) NO se cachean: siempre van a la red.
const CACHE = 'app-shell-v1'; // cambia el número en cada versión publicada
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // APIs externas: red directa
  if (req.mode === 'navigate') {
    // Navegación: red primero, caché si no hay conexión
    event.respondWith(fetch(req).catch(() => caches.match('/index.html')));
    return;
  }
  // Archivos estáticos: caché primero, luego red
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }))
  );
});
