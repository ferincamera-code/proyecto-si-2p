// P19 · Mis pedidos (HU-18): newest first, with number, date, total and status.
import { esc, formatDateTime, money } from '../core/format.js';
import { orderNumber } from '../core/orders.js';
import { statusBadge } from './order.js';
import { emptyState, errorBox, skeleton } from './ui.js';

export async function render(ctx) {
  const { el, api } = ctx;
  el.innerHTML = skeleton(4);
  let orders;
  try {
    orders = await api.listMyOrders();
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!orders.length) {
    el.innerHTML = emptyState('Aún no tienes pedidos', '<a class="btn" href="#/catalogo">Ver catálogo</a>'); // HU-18 C3
    return;
  }
  el.innerHTML = `<ul class="list">${orders
    .map(
      (o) => `<li><a class="row" href="#/pedido/${o.id}">
        <span><strong>${orderNumber(o.id)}</strong> · <span class="muted small">${esc(formatDateTime(o.createdAt))}</span><br>${statusBadge(o.status)}
        ${o.status === 'pending_payment' && o.rejectionReason ? '<span class="badge danger">Pago rechazado</span>' : ''}</span>
        <strong>${money(o.total)}</strong></a></li>`,
    )
    .join('')}</ul>`;
}
