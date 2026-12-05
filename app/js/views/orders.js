// P21 · Pedidos (personal): app orders by status (HU-09). Only admin and sellers.
import { DELIVERY_LABELS } from '../core/catalog.js';
import { esc, formatDateTime, money } from '../core/format.js';
import { orderNumber } from '../core/orders.js';
import { statusBadge } from './order.js';
import { emptyState, errorBox, skeleton } from './ui.js';

const FILTERS = [
  ['payment_review', 'Por verificar'],
  ['pending_payment', 'Pendientes de pago'],
  ['paid', 'Pagados'],
  ['shipped', 'Enviados'],
  ['ready_for_pickup', 'Para retirar'],
  ['delivered', 'Entregados'],
  ['cancelled', 'Cancelados'],
  ['', 'Todos'],
];
let current = 'payment_review';

export async function render(ctx) {
  const { el, api } = ctx;
  el.innerHTML = skeleton(4);
  let orders;
  try {
    orders = await api.listOrders();
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const count = (status) => orders.filter((o) => !status || o.status === status).length;
  const list = orders.filter((o) => !current || o.status === current);
  el.innerHTML = `
    <div class="chips" role="group" aria-label="Estado">${FILTERS.map(
      ([status, label]) => `<button type="button" class="chip" data-status="${status}" aria-pressed="${current === status}">${label} (${count(status)})</button>`,
    ).join('')}</div>
    ${
      list.length
        ? `<ul class="list">${list
            .map(
              (o) => `<li><a class="row" href="#/gestion-pedido/${o.id}">
                <span><strong>${orderNumber(o.id)}</strong> · ${esc(o.customerName || 'Clienta')}<br>
                <span class="muted small">${esc(DELIVERY_LABELS[o.deliveryMethod])} · ${esc(formatDateTime(o.createdAt))}</span><br>${statusBadge(o.status)}</span>
                <strong>${money(o.total)}</strong></a></li>`,
            )
            .join('')}</ul>`
        : emptyState('No hay pedidos en este estado')
    }`;
  el.querySelectorAll('[data-status]').forEach((b) =>
    b.addEventListener('click', () => {
      current = b.dataset.status;
      render(ctx);
    }),
  );
}
