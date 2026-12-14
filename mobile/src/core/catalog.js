// Fixed lists shared by the whole app (they match the enums of supabase/schema.sql).

// Channels a seller can register by hand (HU-06). 'app' sales are created only by paid orders (HU-09).
export const CHANNELS = ['store', 'instagram', 'whatsapp', 'tiktok', 'web'];
export const ALL_CHANNELS = [...CHANNELS, 'app'];
export const CHANNEL_LABELS = {
  store: 'Tienda',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  tiktok: 'TikTok',
  web: 'Web',
  app: 'App',
};

export const ORDER_STATUS_LABELS = {
  pending_payment: 'Pendiente de pago',
  payment_review: 'Pago por verificar',
  paid: 'Pagado',
  shipped: 'Enviado',
  ready_for_pickup: 'Listo para retirar',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};
export const DELIVERY_LABELS = { shipping: 'Envío', pickup: 'Retiro en tienda' };
export const AVAILABILITY_LABELS = { available: 'Disponible', last_units: 'Últimas unidades', sold_out: 'Agotado' };

export const CATEGORIES = ['vestido', 'blusa', 'corset', 'conjunto', 'pantalon', 'falda', 'body', 'accesorio'];
export const CATEGORY_LABELS = {
  vestido: 'Vestidos',
  blusa: 'Blusas',
  corset: 'Corsets',
  conjunto: 'Conjuntos',
  pantalon: 'Pantalones',
  falda: 'Faldas',
  body: 'Bodies',
  accesorio: 'Accesorios',
};

export const SIZE_SUGGESTIONS = ['XS', 'S', 'M', 'L', 'XL', 'Única'];

export const ROLE_LABELS = {
  admin: 'Administradora',
  seller: 'Vendedora',
  inventory: 'Encargada de inventario',
  customer: 'Clienta',
};

export const MOVEMENT_LABELS = { entry: 'Ingreso', adjustment: 'Ajuste', sale: 'Venta', order: 'Pedido (reserva)', order_cancel: 'Pedido cancelado' };

export const DEFAULT_SETTINGS = {
  lowStockThreshold: 3, // SUPUESTO (HU-12)
  aiDailyLimit: 30, // SUPUESTO (HU-14)
  customerAiDailyLimit: 10, // SUPUESTO (HU-21): questions per customer per day
  privacyVersion: '1.1', // 1.1 (13/12/2026): the policy explains the customer assistant
  duplicateWindowMinutes: 10,
  shippingFee: 5, // SUPUESTO (HU-08 C7)
  orderPaymentHours: 48, // SUPUESTO (HU-08 C5)
  bankName: 'Banco de ejemplo (cambiar)', // SUPUESTO: fictitious until the admin changes them
  bankAccountType: 'Cuenta de ahorros',
  bankAccountNumber: '0000000000',
  bankAccountHolder: 'Marielisa Taller de Modas (cambiar)',
};
