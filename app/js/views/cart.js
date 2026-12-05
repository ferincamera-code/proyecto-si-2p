// P17 · Carrito: delivery, address and order confirmation (HU-08 C1, C4, C6, C7; HU-11 C2).
import { esc, money } from '../core/format.js';
import { cartTotals, MAX_UNITS_PER_LINE, reconcileCart, setCartQuantity, validateCheckout, orderNumber } from '../core/orders.js';
import { isCustomer } from '../core/roles.js';
import { clearCart, loadCart, saveCart } from './cartStore.js';
import { emptyState, errorBox, skeleton } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  el.innerHTML = skeleton(3);
  let cart = loadCart();
  let info;
  let removed = [];
  try {
    const [catalog, storeInfo, profile] = await Promise.all([
      api.getCatalog(),
      api.getStoreInfo(),
      isCustomer(state.user) ? api.getMyCustomerProfile().catch(() => null) : Promise.resolve(null),
    ]);
    info = storeInfo;
    const result = reconcileCart(cart, catalog);
    removed = result.removed;
    if (removed.length) cart = saveCart(result.cart);
    else cart = { ...cart, lines: result.cart.lines };
    if (!cart.address && profile?.address) cart.address = profile.address;
  } catch (error) {
    // Without connection the cart is still shown (it lives on the phone); confirming needs internet.
    info = { shippingFee: state.settings?.shippingFee ?? 5 };
    if (error.code !== 'offline') {
      el.innerHTML = errorBox(await ctx.handleError(error), true);
      el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
      return;
    }
  }
  let message = removed.length ? errorBox(`Quitamos del carrito lo que se agotó: ${removed.join(', ')}`) : '';
  let busy = false;

  function draw() {
    if (!cart.lines.length) {
      el.innerHTML = message + emptyState('Tu carrito está vacío', '<a class="btn" href="#/catalogo">Ver catálogo</a>');
      return;
    }
    const totals = cartTotals(cart, cart.delivery, info.shippingFee);
    el.innerHTML = `
      <ul class="list">${cart.lines
        .map(
          (l) => `<li class="cart-line">
            <span class="name">${esc(l.productName)} ${esc(l.size)}/${esc(l.color)}<br><span class="muted small">${money(l.price)} c/u${l.availability === 'last_units' ? ' · Últimas unidades' : ''}</span></span>
            <span class="qty"><button type="button" data-dec="${l.variantId}" aria-label="Quitar una unidad">−</button><span>${l.quantity}</span><button type="button" data-inc="${l.variantId}" aria-label="Agregar una unidad" ${l.quantity >= MAX_UNITS_PER_LINE ? 'disabled' : ''}>+</button></span>
          </li>`,
        )
        .join('')}</ul>
      <p class="label" id="del-label">Entrega *</p>
      <div class="chips" role="group" aria-labelledby="del-label">
        <button type="button" class="chip" data-delivery="shipping" aria-pressed="${cart.delivery === 'shipping'}">Envío (${money(info.shippingFee)})</button>
        <button type="button" class="chip" data-delivery="pickup" aria-pressed="${cart.delivery === 'pickup'}">Retiro en tienda</button>
      </div>
      ${
        cart.delivery === 'shipping'
          ? `<div class="field"><label for="address">Dirección de envío *</label><textarea id="address" rows="2" maxlength="200" autocomplete="street-address" placeholder="Calle, número, ciudad y referencia">${esc(cart.address)}</textarea></div>`
          : cart.delivery === 'pickup'
            ? '<p class="muted small">Retiras en la tienda: Flores entre Malecón y General Barona, Babahoyo.</p>'
            : ''
      }
      <div class="card">
        <div class="row"><span>Subtotal</span><span>${money(totals.subtotal)}</span></div>
        <div class="row"><span>Envío</span><span>${cart.delivery === 'shipping' ? money(totals.shipping) : '$0,00'}</span></div>
        <div class="total-row"><span>Total</span><span>${money(totals.total)}</span></div>
        <p class="muted small" style="margin-bottom:0">Pagas por transferencia; al confirmar verás los datos de la cuenta.</p>
      </div>
      <div id="msg">${message}</div>
      <div class="sticky-action">${
        isCustomer(state.user)
          ? `<button class="btn" type="button" id="confirm" ${busy ? 'disabled' : ''}>${busy ? 'Confirmando…' : 'Confirmar pedido'}</button>`
          : state.user
            ? '<p class="alert info">Solo las cuentas de clientas pueden hacer pedidos.</p>'
            : '<a class="btn" href="#/login" id="login-to-order">Inicia sesión para pedir</a><p style="text-align:center;margin:8px 0 0"><a href="#/registro">o crea tu cuenta</a></p>'
      }</div>`;
    bind();
  }

  function bind() {
    el.querySelectorAll('[data-inc],[data-dec]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = Number(b.dataset.inc || b.dataset.dec);
        const line = cart.lines.find((l) => l.variantId === id);
        cart = saveCart({ ...setCartQuantity(cart, id, line.quantity + (b.dataset.inc ? 1 : -1)), delivery: cart.delivery, address: cart.address });
        message = '';
        draw();
      }),
    );
    el.querySelectorAll('[data-delivery]').forEach((b) =>
      b.addEventListener('click', () => {
        cart = saveCart({ ...cart, delivery: b.dataset.delivery }, { linesChanged: false });
        message = '';
        draw();
      }),
    );
    const address = el.querySelector('#address');
    address?.addEventListener('input', () => {
      cart = saveCart({ ...cart, address: address.value }, { linesChanged: false });
    });
    el.querySelector('#login-to-order')?.addEventListener('click', () => {
      try {
        sessionStorage.setItem('marielisa-return', 'carrito');
      } catch {
        /* ignore */
      }
    });
    el.querySelector('#confirm')?.addEventListener('click', confirm);
  }

  async function confirm() {
    if (busy) return;
    try {
      validateCheckout({ lines: cart.lines, delivery: cart.delivery, address: cart.address });
    } catch (error) {
      message = errorBox(error.message);
      draw();
      return;
    }
    busy = true;
    message = '';
    draw();
    try {
      const result = await api.placeOrder({
        items: cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        delivery: cart.delivery,
        address: cart.delivery === 'shipping' ? cart.address : '',
        clientRequestId: cart.requestId,
      });
      clearCart();
      ctx.toast(`Pedido ${orderNumber(result.orderId)} creado. Ahora sube tu comprobante`);
      ctx.go('pedido', result.orderId);
    } catch (error) {
      busy = false;
      message = errorBox(await ctx.handleError(error)); // the cart is kept (HU-11 C2)
      if (ctx.isCurrent()) draw();
    }
  }

  draw();
}
