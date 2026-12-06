// Small fictitious dataset for the tests (no real customers).
export const NOW = new Date(2026, 11, 5, 11, 0, 0); // Saturday 05/12/2026 11:00 local time

export function minutesAgo(min, now = NOW) {
  return new Date(now.getTime() - min * 60000).toISOString();
}

export function products() {
  return [
    {
      id: 1, name: 'Falda short', category: 'falda', price: 35, active: true,
      variants: [
        { id: 11, size: 'M', color: 'Beige', stock: 4, active: true },
        { id: 12, size: 'M', color: 'Negro', stock: 0, active: true },
        { id: 13, size: 'S', color: 'Beige', stock: 2, active: true },
        { id: 14, size: 'L', color: 'Negro', stock: 9, active: true },
      ],
    },
    {
      id: 2, name: 'Vestido Amelie', category: 'vestido', price: 80, active: true,
      variants: [
        { id: 21, size: 'M', color: 'Negro', stock: 2, active: true },
        { id: 22, size: 'L', color: 'Negro', stock: 0, active: true },
        { id: 23, size: 'S', color: 'Rojo', stock: 8, active: true },
      ],
    },
    { id: 3, name: 'Vestido Valentina', category: 'vestido', price: 90, active: false, variants: [{ id: 31, size: 'M', color: 'Rojo', stock: 0, active: true }] },
  ];
}

export function sales() {
  return [
    { id: 154, channel: 'instagram', total: 35, createdAt: minutesAgo(5), items: [{ variantId: 11, quantity: 1, unitPrice: 35 }], customer: { name: 'María Ejemplo', phone: '0990000001' } },
    { id: 153, channel: 'store', total: 80, createdAt: minutesAgo(60 * 24), items: [{ variantId: 21, quantity: 1, unitPrice: 80 }], customer: null },
    { id: 152, channel: 'whatsapp', total: 70, createdAt: minutesAgo(60 * 24 * 2), items: [{ variantId: 12, quantity: 2, unitPrice: 35 }], customer: { name: '', phone: '0990000002' } },
    { id: 140, channel: 'tiktok', total: 160, createdAt: minutesAgo(60 * 24 * 20), items: [{ variantId: 23, quantity: 2, unitPrice: 80 }], customer: null },
  ];
}

/** In-memory replacement of localStorage. */
export function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}
