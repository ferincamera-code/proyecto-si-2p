// Service worker: keeps the app shell in cache so it opens without internet (HU-11).
// Data calls (Supabase, Gemini, CDN) are NOT cached: they always go to the network.
// The version only needs to change when the list below changes.
const CACHE = 'marielisa-v1.1.0';
const SHELL = [
  './',
  'index.html',
  'privacidad.html',
  'manifest.webmanifest',
  'css/styles.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png',
  'js/app.js',
  'js/boot.js',
  'js/config.js',
  'js/core/catalog.js',
  'js/core/errors.js',
  'js/core/format.js',
  'js/core/insights.js',
  'js/core/orders.js',
  'js/core/roles.js',
  'js/core/sales.js',
  'js/core/settings.js',
  'js/core/stock.js',
  'js/core/validate.js',
  'js/services/api.js',
  'js/services/cloud.js',
  'js/services/demoPhotos.js',
  'js/services/local.js',
  'js/services/seed.js',
  'js/views/account.js',
  'js/views/alerts.js',
  'js/views/assistant.js',
  'js/views/cart.js',
  'js/views/cartStore.js',
  'js/views/home.js',
  'js/views/inventory.js',
  'js/views/login.js',
  'js/views/more.js',
  'js/views/movement.js',
  'js/views/myOrders.js',
  'js/views/newSale.js',
  'js/views/noAccess.js',
  'js/views/order.js',
  'js/views/orderDetail.js',
  'js/views/orders.js',
  'js/views/password.js',
  'js/views/privacy.js',
  'js/views/product.js',
  'js/views/productForm.js',
  'js/views/recover.js',
  'js/views/register.js',
  'js/views/sales.js',
  'js/views/shop.js',
  'js/views/shopProduct.js',
  'js/views/ui.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

// Network first for every file of the app, so a new version published on Cloudflare arrives at once;
// the cached copy is used only when there is no connection.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // APIs and CDN: network only
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
      ),
  );
});
