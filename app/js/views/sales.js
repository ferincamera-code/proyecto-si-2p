// P5 · Ventas: list by period and channel (HU-06, HU-10, HU-15 C3).
import { ALL_CHANNELS, CHANNEL_LABELS } from '../core/catalog.js';
import { esc, formatDateTime, money, saleNumber } from '../core/format.js';
import { can } from '../core/roles.js';
import { indexVariants, periodStart, summarizeSales } from '../core/sales.js';
import { emptyState, errorBox, skeleton } from './ui.js';

const PERIODS = [
  ['today', 'Hoy'],
  ['last7', '7 días'],
  ['last30', '30 días'],
];
const filters = { period: 'today', channel: 'all' };

export async function render(ctx) {
  const { el, api, state } = ctx;
  const canCreate = can(state.user, 'sales.create');
  const showCustomer = can(state.user, 'sales.viewCustomer');
  el.innerHTML = `
    ${can(state.user, 'orders.manage') ? '<a class="alert info row-link" href="#/pedidos"><span>📦 Pedidos de la app</span><strong>Ver</strong></a>' : ''}
    <div class="chips" role="group" aria-label="Periodo">${PERIODS.map(
      ([key, label]) => `<button type="button" class="chip" data-period="${key}" aria-pressed="${filters.period === key}">${label}</button>`,
    ).join('')}</div>
    <div class="chips" role="group" aria-label="Canal">
      <button type="button" class="chip" data-channel="all" aria-pressed="${filters.channel === 'all'}">Todos</button>
      ${ALL_CHANNELS.map((ch) => `<button type="button" class="chip" data-channel="${ch}" aria-pressed="${filters.channel === ch}">${CHANNEL_LABELS[ch]}</button>`).join('')}
    </div>
    <div id="sales-list">${skeleton(4)}</div>
    ${canCreate ? '<div class="sticky-action"><a class="btn" href="#/nueva-venta">+ Nueva venta</a></div>' : ''}`;

  el.querySelectorAll('[data-period]').forEach((b) =>
    b.addEventListener('click', () => {
      filters.period = b.dataset.period;
      render(ctx);
    }),
  );
  el.querySelectorAll('[data-channel]').forEach((b) =>
    b.addEventListener('click', () => {
      filters.channel = b.dataset.channel;
      render(ctx);
    }),
  );

  const listEl = el.querySelector('#sales-list');
  let products, sales;
  try {
    [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart(filters.period) })]);
  } catch (error) {
    listEl.innerHTML = errorBox(await ctx.handleError(error), true);
    listEl.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (filters.channel !== 'all') sales = sales.filter((s) => s.channel === filters.channel);
  if (!sales.length) {
    listEl.innerHTML = emptyState(filters.period === 'today' ? 'Aún no hay ventas hoy' : 'No hay ventas en este periodo');
    return;
  }
  const index = indexVariants(products);
  const summary = summarizeSales(sales);
  listEl.innerHTML = `
    <p class="muted">${summary.count} ${summary.count === 1 ? 'venta' : 'ventas'} · ${summary.units} prendas · <strong>${money(summary.total)}</strong></p>
    <ul class="list">${sales
      .map((s) => {
        const items = s.items
          .map((i) => {
            const hit = index.get(String(i.variantId));
            const name = hit ? `${hit.product.name} ${hit.variant.size}/${hit.variant.color}` : 'Prenda';
            return `${esc(name)} ×${i.quantity}`;
          })
          .join(', ');
        const customer =
          showCustomer && s.customer && (s.customer.name || s.customer.phone)
            ? `<div class="muted small">Clienta: ${esc([s.customer.name, s.customer.phone].filter(Boolean).join(' · '))}</div>`
            : '';
        return `<li>
          <div class="row"><span><strong>${saleNumber(s.id)}</strong> · ${CHANNEL_LABELS[s.channel]}${s.cancelledAt ? ' <span class="badge danger">Anulada</span>' : ''}</span><strong${s.cancelledAt ? ' style="text-decoration:line-through"' : ''}>${money(s.total)}</strong></div>
          <div class="muted small">${items}</div>
          ${customer}
          <div class="muted small">${esc(formatDateTime(s.createdAt))} · ${esc(s.sellerName)}${
            s.duplicateConfirmed ? ` · <span class="badge warn" title="Registrada con &quot;Registrar de todas formas&quot;">Confirmada como no duplicada</span>` : ''
          }</div>
        </li>`;
      })
      .join('')}</ul>`;
}
