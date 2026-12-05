// P22 · Detalle del pedido (personal): proof, payment review and status changes (HU-09).
import { ORDER_STATUS_LABELS } from '../core/catalog.js';
import { esc, formatDateTime } from '../core/format.js';
import { canCancel, nextStatuses, orderNumber } from '../core/orders.js';
import { itemsHtml, statusBadge } from './order.js';
import { errorBox, showDialog, skeleton } from './ui.js';

const ACTION_LABELS = { shipped: 'Marcar como enviado', ready_for_pickup: 'Listo para retirar', delivered: 'Marcar como entregado' };

export async function render(ctx) {
  const { el, api } = ctx;
  const id = Number(ctx.param);
  el.innerHTML = skeleton(4);
  let order;
  let proofUrl = null;
  try {
    order = (await api.listOrders()).find((o) => o.id === id);
    if (order?.hasProof) proofUrl = await api.getProofUrl(id).catch(() => null);
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!order) {
    el.innerHTML = errorBox('El pedido no existe.') + '<a class="btn secondary" href="#/pedidos">Pedidos</a>';
    return;
  }
  ctx.setHeader({ title: `Pedido ${orderNumber(order.id)}`, back: '#/pedidos' });
  const isPdf = order.proofType === 'application/pdf';
  const proofHtml = order.hasProof
    ? `<div class="card"><h2>Comprobante</h2>
        <p class="muted small">Subido el ${esc(formatDateTime(order.proofUploadedAt))}</p>
        ${
          proofUrl && !isPdf
            ? `<a href="${esc(proofUrl)}" target="_blank" rel="noopener"><img class="proof" src="${esc(proofUrl)}" alt="Comprobante del pedido ${orderNumber(order.id)}"></a>`
            : proofUrl
              ? `<a class="btn secondary" href="${esc(proofUrl)}" target="_blank" rel="noopener">Abrir comprobante (PDF)</a>`
              : '<p class="muted">PDF recibido (en el modo demostración no se guarda el archivo).</p>'
        }</div>`
    : '';
  const next = nextStatuses(order);
  el.innerHTML = `
    <div class="card">
      <div class="row">${statusBadge(order.status)}<span class="muted small">${esc(formatDateTime(order.createdAt))}</span></div>
      <p style="margin:10px 0 0"><strong>${esc(order.customerName || 'Clienta')}</strong>${order.customerPhone ? ' · ' + esc(order.customerPhone) : ''}</p>
      ${order.status === 'pending_payment' ? `<p class="muted small" style="margin:4px 0 0">Plazo para el comprobante: ${esc(formatDateTime(order.paymentDueAt))}</p>` : ''}
      ${order.rejectionReason && order.status === 'pending_payment' ? `<p class="small" style="margin:4px 0 0">Último rechazo: ${esc(order.rejectionReason)}</p>` : ''}
    </div>
    ${proofHtml}
    <div id="msg"></div>
    ${
      order.status === 'payment_review'
        ? `<div class="stack"><button class="btn" type="button" id="approve">Pago confirmado</button>
            <div class="field" style="margin:0"><label for="reason">Motivo del rechazo</label><input id="reason" maxlength="200" placeholder="Ej.: el monto no coincide"></div>
            <button class="btn secondary" type="button" id="reject">Rechazar pago</button></div>`
        : ''
    }
    ${next.map((s) => `<div class="actions"><button class="btn" type="button" data-next="${s}">${ACTION_LABELS[s]}</button></div>`).join('')}
    <p class="section-title">Prendas</p>
    ${itemsHtml(order)}
    ${canCancel(order) ? '<div class="actions"><button class="btn danger" type="button" id="cancel">Cancelar pedido</button></div>' : ''}`;

  const msg = el.querySelector('#msg');
  const act = async (fn, okText) => {
    el.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      await fn();
      ctx.toast(okText);
      render(ctx);
    } catch (error) {
      msg.innerHTML = errorBox(await ctx.handleError(error));
      el.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  };
  el.querySelector('#approve')?.addEventListener('click', () =>
    act(() => api.reviewPayment(id, true), 'Pago confirmado: se registró la venta del canal App'),
  );
  el.querySelector('#reject')?.addEventListener('click', () => {
    const reason = el.querySelector('#reason').value.trim();
    if (!reason) {
      msg.innerHTML = errorBox('Escribe el motivo del rechazo');
      return;
    }
    act(() => api.reviewPayment(id, false, reason), 'Pago rechazado; la clienta verá el motivo');
  });
  el.querySelectorAll('[data-next]').forEach((b) =>
    b.addEventListener('click', () => act(() => api.setOrderStatus(id, b.dataset.next), `Pedido ${ORDER_STATUS_LABELS[b.dataset.next].toLowerCase()}`)),
  );
  el.querySelector('#cancel')?.addEventListener('click', async () => {
    const choice = await showDialog({
      title: `¿Cancelar el pedido ${orderNumber(id)}?`,
      bodyHtml: '<p>Las prendas vuelven al stock. Si ya estaba pagado, su venta queda anulada y tendrás que devolver la transferencia.</p>',
      buttons: [
        { label: 'No, volver', value: 'no', className: 'secondary' },
        { label: 'Sí, cancelar pedido', value: 'yes', className: 'danger' },
      ],
    });
    if (choice === 'yes') act(() => api.cancelOrder(id), 'Pedido cancelado; las prendas volvieron al stock');
  });
}
