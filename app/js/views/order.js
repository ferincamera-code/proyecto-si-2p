// P18 · Pedido y pago (clienta): transfer data, payment proof and status (HU-08 C1–C3 and C5, HU-18 C2).
import { DELIVERY_LABELS, ORDER_STATUS_LABELS } from '../core/catalog.js';
import { esc, formatDateTime, money } from '../core/format.js';
import { orderNumber, validateProofFile } from '../core/orders.js';
import { errorBox, resizeImage, skeleton } from './ui.js';

const STATUS_BADGE = { pending_payment: 'warn', payment_review: '', paid: 'ok', shipped: 'ok', ready_for_pickup: 'ok', delivered: 'ok', cancelled: 'danger' };
const STATUS_HELP = {
  payment_review: 'Recibimos tu comprobante. Te avisaremos aquí cuando se confirme el pago.',
  paid: 'Pago confirmado. Estamos preparando tu pedido.',
  shipped: 'Tu pedido va en camino.',
  ready_for_pickup: 'Tu pedido está listo para retirar en la tienda.',
  delivered: 'Pedido entregado. ¡Gracias por tu compra!',
  cancelled: 'Este pedido se canceló y las prendas volvieron a estar disponibles.',
};

export function statusBadge(status) {
  return `<span class="badge ${STATUS_BADGE[status] ?? ''}">${esc(ORDER_STATUS_LABELS[status])}</span>`;
}

export function itemsHtml(order) {
  return `<ul class="list">${order.items
    .map((i) => `<li class="row"><span>${esc(i.productName)} ${esc(i.size)}/${esc(i.color)} ×${i.quantity}</span><strong>${money(i.unitPrice * i.quantity)}</strong></li>`)
    .join('')}</ul>
    <div class="card">
      <div class="row"><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
      <div class="row"><span>Envío</span><span>${money(order.shippingFee)}</span></div>
      <div class="total-row"><span>Total</span><span>${money(order.total)}</span></div>
      <p class="muted small" style="margin-bottom:0">${esc(DELIVERY_LABELS[order.deliveryMethod])}${order.shippingAddress ? ': ' + esc(order.shippingAddress) : ''}</p>
    </div>`;
}

export async function render(ctx) {
  const { el, api } = ctx;
  const id = Number(ctx.param);
  el.innerHTML = skeleton(4);
  let order, info;
  try {
    [order, info] = await Promise.all([api.listMyOrders().then((list) => list.find((o) => o.id === id)), api.getStoreInfo()]);
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!order) {
    el.innerHTML = errorBox('No encontramos este pedido.') + '<a class="btn secondary" href="#/mis-pedidos">Mis pedidos</a>';
    return;
  }
  ctx.setHeader({ title: `Pedido ${orderNumber(order.id)}`, back: '#/mis-pedidos' });
  const waiting = order.status === 'pending_payment';
  el.innerHTML = `
    <div class="card">
      <div class="row"><strong>${statusBadge(order.status)}</strong><span class="muted small">${esc(formatDateTime(order.createdAt))}</span></div>
      ${
        waiting
          ? `<p style="margin-bottom:0">Sube tu comprobante antes del <strong>${esc(formatDateTime(order.paymentDueAt))}</strong>; si no, el pedido se cancela y las prendas vuelven a estar disponibles.</p>`
          : `<p style="margin-bottom:0">${esc(STATUS_HELP[order.status] || '')}</p>`
      }
    </div>
    ${order.rejectionReason && waiting ? `<div class="alert error" role="alert"><strong>Pago rechazado:</strong> ${esc(order.rejectionReason)}</div>` : ''}
    ${
      waiting
        ? `<div class="card">
            <h2>Datos para la transferencia</h2>
            <div class="row"><span>Monto</span><strong>${money(order.total)}</strong></div>
            <div class="row"><span>Banco</span><span class="right">${esc(info.bankName)}</span></div>
            <div class="row"><span>Tipo</span><span>${esc(info.bankAccountType)}</span></div>
            <div class="row"><span>Número</span><strong>${esc(info.bankAccountNumber)}</strong></div>
            <div class="row"><span>Titular</span><span class="right">${esc(info.bankAccountHolder)}</span></div>
            ${api.mode === 'demo' ? '<p class="muted small" style="margin-bottom:0">Datos ficticios del modo demostración.</p>' : ''}
          </div>
          <div class="field">
            <span class="label">Comprobante (foto o PDF, hasta 5 MB)</span>
            <input id="proof" class="visually-hidden" type="file" accept="image/*,application/pdf">
            <label for="proof" class="btn" style="cursor:pointer">${order.rejectionReason ? 'Subir otro comprobante' : 'Subir comprobante'}</label>
          </div>
          <div id="msg"></div>`
        : ''
    }
    <p class="section-title">Prendas</p>
    ${itemsHtml(order)}`;

  el.querySelector('#proof')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    const msg = el.querySelector('#msg');
    const error = validateProofFile(file);
    if (error) {
      msg.innerHTML = errorBox(error); // HU-08 C3: the order does not change
      e.target.value = '';
      return;
    }
    msg.innerHTML = '<div class="alert info" role="status">Subiendo comprobante…</div>';
    try {
      const proof = { blob: file, type: file.type, name: file.name, size: file.size };
      if (api.mode === 'demo' && file.type.startsWith('image/')) {
        proof.dataUrl = (await resizeImage(file, 900, 0.8)).dataUrl; // the demo keeps a small copy in the browser
      }
      await api.uploadPaymentProof(order.id, proof);
      ctx.toast('Comprobante enviado. Tu pago está por verificar');
      render(ctx);
    } catch (err) {
      msg.innerHTML = errorBox(await ctx.handleError(err));
      e.target.value = '';
    }
  });
}
