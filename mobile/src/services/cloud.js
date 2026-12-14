// Real mode: Supabase (Auth, tables protected by RLS, server functions and the `assistant` Edge Function).
// Same interface as local.js. Adapted from the web version for React Native: the session is saved with
// AsyncStorage, photos arrive as base64 from expo-image-picker and the password is recovered with a
// 6-digit code from the email (Expo Go cannot receive the web link).
import { AppError, OFFLINE_MESSAGE } from '../core/errors.js';
import { dayKey } from '../core/format.js';
import { DEFAULT_SETTINGS } from '../core/catalog.js';
import { validateSettings } from '../core/settings.js';
import { validateProofFile } from '../core/orders.js';
import { validateRegistration } from '../core/validate.js';
import { newRequestId } from '../core/sales.js';
import { base64ToArrayBuffer } from './base64.js';

const AI_TIMEOUT_MS = 15000; // HU-14 C4
const PHOTO_BUCKET = 'product-photos';
const PROOF_BUCKET = 'payment-proofs';

const SETTING_KEYS = {
  low_stock_threshold: 'lowStockThreshold',
  ai_daily_limit: 'aiDailyLimit',
  privacy_version: 'privacyVersion',
  duplicate_window_minutes: 'duplicateWindowMinutes',
  shipping_fee: 'shippingFee',
  order_payment_hours: 'orderPaymentHours',
  bank_name: 'bankName',
  bank_account_type: 'bankAccountType',
  bank_account_number: 'bankAccountNumber',
  bank_account_holder: 'bankAccountHolder',
};
const TEXT_SETTINGS = ['privacyVersion', 'bankName', 'bankAccountType', 'bankAccountNumber', 'bankAccountHolder'];

const mapOrder = (o) => ({
  id: o.id,
  customerId: o.customer_id,
  status: o.status,
  deliveryMethod: o.delivery_method,
  customerName: o.customer_name,
  customerPhone: o.customer_phone,
  shippingAddress: o.shipping_address,
  subtotal: Number(o.subtotal),
  shippingFee: Number(o.shipping_fee),
  total: Number(o.total),
  paymentDueAt: o.payment_due_at,
  proofUploadedAt: o.proof_uploaded_at,
  hasProof: Boolean(o.proof_path),
  proofName: o.proof_path ? o.proof_path.split('/').pop() : null,
  proofType: o.proof_path && o.proof_path.endsWith('.pdf') ? 'application/pdf' : o.proof_path ? 'image/*' : null,
  rejectionReason: o.rejection_reason,
  saleId: o.sale_id,
  customerDeleted: o.customer_deleted,
  createdAt: o.created_at,
  updatedAt: o.updated_at,
  items: (o.order_items || [])
    .map((i) => ({ variantId: i.variant_id, quantity: i.quantity, unitPrice: Number(i.unit_price), productName: i.product_name, size: i.size, color: i.color }))
    .sort((a, b) => a.variantId - b.variantId),
});

function isNetworkError(error) {
  const text = String(error?.message || error || '');
  return error instanceof TypeError || /network request failed|failed to fetch|networkerror|load failed|fetch/i.test(text);
}

/** Converts Supabase / network errors into AppError with a message for the user. */
function toAppError(error) {
  if (error instanceof AppError) return error;
  if (isNetworkError(error)) return new AppError('offline', OFFLINE_MESSAGE);
  const message = String(error?.message || '');
  if (error?.code === 'P0001') {
    // Messages raised by our SQL functions are already written for the user.
    const code = message.startsWith('Ya no hay stock') ? 'no_stock' : 'validation';
    return new AppError(code, message);
  }
  if (error?.code === '42501' || /permission denied|row-level security/i.test(message)) {
    return new AppError('forbidden', 'No tienes permiso para esta acción');
  }
  if (/jwt|refresh token|not authenticated/i.test(message)) {
    return new AppError('auth', 'Tu sesión terminó. Vuelve a iniciar sesión');
  }
  return new AppError('unknown', 'Ocurrió un error. Intenta de nuevo');
}

/**
 * @param config CONFIG from src/config.js
 * @param deps { loadLibrary, authStorage (AsyncStorage), appState (react-native AppState), isOnline, aiTimeoutMs }
 */
export function createCloudApi(
  config,
  { loadLibrary, authStorage = undefined, appState = null, isOnline = () => true, aiTimeoutMs = AI_TIMEOUT_MS } = {},
) {
  let client = null;
  let staffNames = null;

  function requireOnline() {
    if (!isOnline()) throw new AppError('offline', OFFLINE_MESSAGE);
  }

  async function run(promise) {
    let result;
    try {
      result = await promise;
    } catch (error) {
      throw toAppError(error);
    }
    if (result?.error) throw toAppError(result.error);
    return result?.data;
  }

  async function names() {
    if (!staffNames) {
      const rows = await run(client.rpc('staff_directory'));
      staffNames = new Map((rows || []).map((r) => [r.id, r.full_name]));
    }
    return staffNames;
  }

  const photoUrl = (path) => (path ? client.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl : '');

  const mapProduct = (p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: Number(p.price),
    photoUrl: photoUrl(p.photo_path),
    active: p.active,
    variants: (p.product_variants || [])
      .map((v) => ({ id: v.id, productId: v.product_id, size: v.size, color: v.color, stock: v.stock, active: v.active }))
      .sort((a, b) => a.color.localeCompare(b.color, 'es') || a.id - b.id),
  });

  return {
    mode: 'cloud',

    async init() {
      if (!config.SUPABASE_URL || !config.SUPABASE_ANON_KEY) {
        throw new AppError('config', 'Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en src/config.js');
      }
      let lib;
      try {
        lib = await loadLibrary();
      } catch {
        throw new AppError('offline', 'No se pudo cargar la conexión con el servidor. Revisa tu internet y recarga.');
      }
      client = lib.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
        auth: { storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      });
      client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') staffNames = null;
      });
      // React Native: refresh the session only while the app is on screen (Supabase recommendation).
      appState?.addEventListener('change', (state) => {
        if (state === 'active') client.auth.startAutoRefresh?.();
        else client.auth.stopAutoRefresh?.();
      });
      await client.auth.getSession();
    },

    async login(email, password) {
      requireOnline();
      try {
        const { error } = await client.auth.signInWithPassword({ email: String(email).trim(), password });
        if (error) throw error;
      } catch (error) {
        if (isNetworkError(error)) throw new AppError('offline', 'Sin conexión. Revisa tu internet e intenta de nuevo');
        throw new AppError('auth', 'Correo o contraseña incorrectos'); // HU-01 C3
      }
      staffNames = null;
      return this.getCurrentUser();
    },

    async logout() {
      staffNames = null;
      await client.auth.signOut().catch(() => {});
    },

    /** HU-01 C4: Supabase emails a 6-digit code (template "Reset Password" with {{ .Token }}). */
    async requestPasswordReset(email) {
      requireOnline();
      // The answer is the same whether or not the email exists (it does not reveal accounts).
      await run(client.auth.resetPasswordForEmail(String(email).trim())).catch((error) => {
        if (error.code === 'offline') throw error;
      });
    },

    /** Checks the code from the email and saves the new password; the user stays signed in. */
    async resetPasswordWithCode(email, code, password) {
      requireOnline();
      try {
        const { error } = await client.auth.verifyOtp({ email: String(email).trim(), token: String(code).trim(), type: 'recovery' });
        if (error) throw error;
      } catch (error) {
        if (isNetworkError(error)) throw new AppError('offline', OFFLINE_MESSAGE);
        throw new AppError('validation', 'El código no es válido o ya venció. Pide uno nuevo');
      }
      await run(client.auth.updateUser({ password }));
      staffNames = null;
      return this.getCurrentUser();
    },

    async updatePassword(password) {
      requireOnline();
      await run(client.auth.updateUser({ password }));
    },

    async getCurrentUser() {
      const { data } = await client.auth.getSession();
      const session = data?.session;
      if (!session) return null;
      const profile = await run(
        client.from('profiles').select('id, full_name, role, active, privacy_version, privacy_accepted_at').eq('id', session.user.id).maybeSingle(),
      );
      if (!profile) return { id: session.user.id, email: session.user.email, fullName: '', role: 'customer', active: true };
      return {
        id: profile.id,
        email: session.user.email,
        fullName: profile.full_name,
        role: profile.role,
        active: profile.active,
        privacyVersion: profile.privacy_version,
        privacyAcceptedAt: profile.privacy_accepted_at,
      };
    },

    async acceptPrivacy(version) {
      requireOnline();
      await run(client.rpc('accept_privacy', { p_version: version }));
      return this.getCurrentUser();
    },

    async getSettings() {
      const rows = await run(client.from('settings').select('key, value'));
      const settings = { ...DEFAULT_SETTINGS };
      for (const row of rows || []) {
        const key = SETTING_KEYS[row.key];
        if (key) settings[key] = TEXT_SETTINGS.includes(key) ? row.value : Number(row.value);
      }
      return settings;
    },

    async updateSettings(changes) {
      requireOnline();
      const next = validateSettings(changes);
      const columns = Object.fromEntries(Object.entries(SETTING_KEYS).map(([db, js]) => [js, db]));
      for (const [key, value] of Object.entries(next)) {
        await run(client.from('settings').update({ value: String(value) }).eq('key', columns[key]));
      }
      return this.getSettings();
    },

    // ---------- Customers (HU-02, HU-07, HU-08, HU-16, HU-18) ----------

    async register({ fullName, email, phone, cedula = '', password, acceptedPrivacy, privacyVersion }) {
      requireOnline();
      const errors = validateRegistration({ fullName, email, phone, cedula, password, acceptedPrivacy });
      const first = Object.values(errors)[0];
      if (first) throw new AppError('validation', first, { errors });
      let result;
      try {
        result = await client.auth.signUp({
          email: String(email).trim(),
          password,
          options: {
            data: { full_name: fullName.trim(), phone: phone.trim(), cedula: String(cedula).trim() || null, privacy_version: privacyVersion },
          },
        });
      } catch (error) {
        throw toAppError(error);
      }
      const { data, error } = result;
      const already = new AppError('validation', 'Este correo ya tiene una cuenta. Inicia sesión', { field: 'email' }); // HU-02 C4
      if (error) {
        if (isNetworkError(error)) throw new AppError('offline', OFFLINE_MESSAGE);
        if (/already|registered|exists/i.test(error.message || '')) throw already;
        if (/password/i.test(error.message || '')) throw new AppError('validation', 'La contraseña no cumple los requisitos de seguridad');
        throw new AppError('validation', 'No se pudo crear la cuenta. Revisa tus datos e intenta de nuevo');
      }
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw already;
      if (!data?.session) {
        throw new AppError('confirm', 'Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.');
      }
      staffNames = null;
      return this.getCurrentUser();
    },

    async getCatalog() {
      const rows = await run(client.rpc('catalog'));
      return (rows || []).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: Number(p.price),
        photoUrl: photoUrl(p.photo_path),
        variants: (p.variants || []).map((v) => ({ id: v.id, size: v.size, color: v.color, availability: v.availability })),
      }));
    },

    async getStoreInfo() {
      const info = await run(client.rpc('store_info'));
      return {
        shippingFee: Number(info.shipping_fee),
        orderPaymentHours: Number(info.order_payment_hours),
        bankName: info.bank_name,
        bankAccountType: info.bank_account_type,
        bankAccountNumber: info.bank_account_number,
        bankAccountHolder: info.bank_account_holder,
        privacyVersion: info.privacy_version,
        customerAiDailyLimit: Number(info.customer_ai_daily_limit ?? 10),
      };
    },

    async getMyCustomerProfile() {
      return run(client.from('customer_profiles').select('phone, cedula, address').maybeSingle());
    },

    async placeOrder({ items, delivery, address = '', clientRequestId }) {
      requireOnline();
      const result = await run(
        client.rpc('place_order', {
          p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
          p_delivery: delivery,
          p_address: address || null,
          p_client_request_id: clientRequestId,
        }),
      );
      return { orderId: result.order_id, total: Number(result.total), paymentDueAt: result.payment_due_at, replayed: result.replayed };
    },

    async listMyOrders() {
      await run(client.rpc('expire_overdue_orders'));
      const rows = await run(client.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }));
      return (rows || []).map(mapOrder);
    },

    /** HU-08 C2 and C3: uploads to the customer's private folder, then registers it in the order. */
    async uploadPaymentProof(orderId, proof) {
      requireOnline();
      const error = validateProofFile(proof);
      if (error) throw new AppError('validation', error);
      const { data } = await client.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) throw new AppError('auth', 'Tu sesión terminó. Vuelve a iniciar sesión');
      const ext = proof.type === 'application/pdf' ? 'pdf' : (proof.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      const path = `${uid}/${orderId}/${newRequestId()}.${ext}`;
      const body = proof.base64 ? base64ToArrayBuffer(proof.base64) : proof.blob;
      await run(client.storage.from(PROOF_BUCKET).upload(path, body, { contentType: proof.type, upsert: false }));
      await run(client.rpc('submit_payment_proof', { p_order_id: orderId, p_path: path }));
    },

    async listOrders({ status = null } = {}) {
      await run(client.rpc('expire_overdue_orders'));
      let query = client.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(500);
      if (status) query = query.eq('status', status);
      return ((await run(query)) || []).map(mapOrder);
    },

    /** Temporary link (10 minutes) to see a payment proof. */
    async getProofUrl(orderId) {
      const row = await run(client.from('orders').select('proof_path').eq('id', orderId).maybeSingle());
      if (!row?.proof_path) return null;
      const signed = await run(client.storage.from(PROOF_BUCKET).createSignedUrl(row.proof_path, 600));
      return signed?.signedUrl || null;
    },

    async reviewPayment(orderId, approve, reason = '') {
      requireOnline();
      await run(client.rpc('review_payment', { p_order_id: orderId, p_approve: Boolean(approve), p_reason: reason || null }));
    },

    async setOrderStatus(orderId, status) {
      requireOnline();
      await run(client.rpc('set_order_status', { p_order_id: orderId, p_status: status }));
    },

    async cancelOrder(orderId) {
      requireOnline();
      await run(client.rpc('cancel_order', { p_order_id: orderId }));
    },

    /** HU-16: first removes her payment proofs from Storage (SQL cannot), then her data and account. */
    async deleteMyAccount() {
      requireOnline();
      const { data } = await client.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) throw new AppError('auth', 'Tu sesión terminó. Vuelve a iniciar sesión');
      const orders = await this.listMyOrders();
      if (orders.some((o) => ['paid', 'shipped', 'ready_for_pickup'].includes(o.status))) {
        throw new AppError('validation', 'Tienes un pedido en curso; podrás eliminar tu cuenta cuando se entregue o cancele');
      }
      const bucket = client.storage.from(PROOF_BUCKET);
      const folders = (await run(bucket.list(uid))) || [];
      const paths = [];
      for (const folder of folders) {
        const files = (await run(bucket.list(`${uid}/${folder.name}`))) || [];
        for (const f of files) paths.push(`${uid}/${folder.name}/${f.name}`);
      }
      if (paths.length) await run(bucket.remove(paths));
      await run(client.rpc('delete_my_account'));
      await client.auth.signOut({ scope: 'local' }).catch(() => {});
    },

    async listProducts() {
      const rows = await run(
        client
          .from('products')
          .select('id, name, category, price, photo_path, active, product_variants(id, product_id, size, color, stock, active)')
          .order('name'),
      );
      return (rows || []).map(mapProduct);
    },

    async saveProduct({ id, name, category, price, active = true, newVariants = [], photo = null }) {
      requireOnline();
      let photoPath = null;
      if (photo?.base64 || photo?.blob) {
        photoPath = `products/${newRequestId()}.jpg`;
        const body = photo.base64 ? base64ToArrayBuffer(photo.base64) : photo.blob;
        await run(client.storage.from(PHOTO_BUCKET).upload(photoPath, body, { contentType: 'image/jpeg', upsert: false }));
      }
      const productId = await run(
        client.rpc('save_product', {
          p_id: id ?? null,
          p_name: name,
          p_category: category,
          p_price: Number(String(price).replace(',', '.')),
          p_active: Boolean(active),
          p_photo_path: photoPath,
          p_variants: newVariants.map((v) => ({ size: v.size, color: v.color })),
        }),
      );
      const products = await this.listProducts();
      return products.find((p) => p.id === productId);
    },

    async adjustStock({ variantId, type, value, reason }) {
      requireOnline();
      const result = await run(
        client.rpc('adjust_stock', { p_variant_id: variantId, p_type: type, p_value: Number(value), p_reason: reason }),
      );
      return { stockAfter: result.stock_after };
    },

    async listMovements({ variantId = null, since = null, limit = 30 } = {}) {
      let query = client.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(limit);
      if (variantId != null) query = query.eq('variant_id', variantId);
      if (since) query = query.gte('created_at', new Date(since).toISOString());
      const [rows, directory] = await Promise.all([run(query), names()]);
      return (rows || []).map((m) => ({
        id: m.id,
        variantId: m.variant_id,
        type: m.type,
        quantity: m.quantity,
        stockAfter: m.stock_after,
        reason: m.reason,
        saleId: m.sale_id,
        orderId: m.order_id,
        createdAt: m.created_at,
        createdBy: m.created_by,
        createdByName: directory.get(m.created_by) || 'Usuaria',
      }));
    },

    async listSales({ since } = {}) {
      let query = client
        .from('sales')
        .select('id, channel, total, created_at, seller_id, duplicate_confirmed, cancelled_at, sale_items(variant_id, quantity, unit_price), sale_customers(customer_name, customer_phone)')
        .order('created_at', { ascending: false })
        .limit(1000);
      if (since) query = query.gte('created_at', new Date(since).toISOString());
      const [rows, directory] = await Promise.all([run(query), names()]);
      return (rows || []).map((s) => {
        // RLS returns no customer rows to the inventory clerk (HU-15 C3).
        const c = Array.isArray(s.sale_customers) ? s.sale_customers[0] : s.sale_customers;
        return {
          id: s.id,
          channel: s.channel,
          total: Number(s.total),
          createdAt: s.created_at,
          sellerId: s.seller_id,
          sellerName: directory.get(s.seller_id) || 'Usuaria',
          duplicateConfirmed: s.duplicate_confirmed,
          items: (s.sale_items || []).map((i) => ({ variantId: i.variant_id, quantity: i.quantity, unitPrice: Number(i.unit_price) })),
          customer: c ? { name: c.customer_name || '', phone: c.customer_phone || '' } : null,
          cancelledAt: s.cancelled_at || null,
        };
      });
    },

    async registerSale({ channel, items, customerName = '', customerPhone = '', clientRequestId, forceDuplicate = false }) {
      requireOnline();
      const result = await run(
        client.rpc('register_sale', {
          p_channel: channel,
          p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
          p_customer_name: customerName || null,
          p_customer_phone: customerPhone || null,
          p_client_request_id: clientRequestId,
          p_force_duplicate: forceDuplicate,
        }),
      );
      if (result.status === 'duplicate') return { status: 'duplicate', duplicateOf: result.duplicate_of };
      return { status: 'ok', saleId: result.sale_id, total: Number(result.total), replayed: result.replayed };
    },

    async getAiUsageToday() {
      const row = await run(client.from('ai_usage').select('count').eq('day', dayKey(new Date())).maybeSingle());
      return row?.count || 0;
    },

    /** Calls the `assistant` Edge Function (Gemini) for the staff (HU-14). The API key never reaches the phone. */
    async askAssistant(question, context) {
      return invokeAssistant({ question, context });
    },

    /**
     * HU-21: the same Edge Function for customers. Only the question is sent: the server checks the
     * session, decides the mode by the profile and builds the customer's context itself.
     */
    async askCustomerAssistant(question) {
      return invokeAssistant({ question });
    },
  };

  async function invokeAssistant(body) {
    requireOnline();
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new AppError('ai_unavailable', 'El asistente no está disponible; respuesta calculada sin IA')), aiTimeoutMs);
    });
    const call = client.functions.invoke('assistant', { body }).then(async ({ data, error }) => {
      if (error) {
        const status = error.context?.status;
        if (status === 429) throw new AppError('ai_limit', 'Llegaste al límite de consultas de hoy');
        if (status === 403) throw new AppError('forbidden', 'No tienes acceso al asistente');
        throw new AppError('ai_unavailable', 'El asistente no está disponible; respuesta calculada sin IA');
      }
      if (!data?.text) throw new AppError('ai_unavailable', 'El asistente no está disponible; respuesta calculada sin IA');
      return { text: data.text, ai: true, ...(data.unknown ? { unknown: true } : {}) };
    });
    try {
      return await Promise.race([call, timeout]);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('ai_unavailable', 'El asistente no está disponible; respuesta calculada sin IA');
    } finally {
      clearTimeout(timer);
    }
  }
}
