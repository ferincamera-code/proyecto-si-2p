// P4 · Inicio: summary of the day by role (HU-01, HU-11, HU-12).
import { ALL_CHANNELS, CHANNEL_LABELS, MOVEMENT_LABELS, ROLE_LABELS } from '../core/catalog.js';
import { esc, formatTime, money } from '../core/format.js';
import { can } from '../core/roles.js';
import { lowStockAlerts } from '../core/stock.js';
import { indexVariants, periodStart, salesOfDay, summarizeSales } from '../core/sales.js';
import { errorBox, skeleton } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  const user = state.user;
  el.innerHTML = skeleton(4);
  let products, sales, movements, toReview;
  try {
    [products, sales, movements, toReview] = await Promise.all([
      api.listProducts(),
      api.listSales({ since: periodStart('last30') }),
      user.role === 'inventory' ? api.listMovements({ since: periodStart('today'), limit: 200 }) : Promise.resolve([]),
      can(user, 'orders.manage') ? api.listOrders({ status: 'payment_review' }) : Promise.resolve([]),
    ]);
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const today = summarizeSales(salesOfDay(sales));
  const alerts = can(user, 'alerts.view') ? lowStockAlerts({ products, sales, threshold: state.settings.lowStockThreshold }) : [];
  const firstName = esc(user.fullName.split(' ')[0] || '');

  const header = `
    <div class="row" style="margin-bottom:12px">
      <h2 style="margin:0;font-size:1.2rem">Hola, ${firstName}</h2>
      <span class="badge">${esc(ROLE_LABELS[user.role])}</span>
    </div>`;

  const alertsBanner = can(user, 'alerts.view')
    ? alerts.length
      ? `<a class="alert warn row-link" href="#/alertas"><span>⚠ ${alerts.length} ${alerts.length === 1 ? 'variante' : 'variantes'} con stock bajo${
          alerts.some((a) => a.soldOut) ? ` (${alerts.filter((a) => a.soldOut).length} agotadas)` : ''
        }</span><strong>Ver</strong></a>`
      : `<div class="alert ok">Todo el stock está sobre el límite.</div>`
    : '';

  const salesBlock = `
    <div class="grid2">
      <div class="stat"><div class="num">${today.count}</div><div class="muted">ventas hoy</div></div>
      <div class="stat"><div class="num">${money(today.total)}</div><div class="muted">vendido hoy</div></div>
    </div>`;

  const channels = `
    <p class="section-title">Ventas de hoy por canal</p>
    <ul class="list">${ALL_CHANNELS.map(
      (ch) => `<li class="row"><span>${CHANNEL_LABELS[ch]}</span><strong>${today.byChannel[ch]?.count || 0}</strong></li>`,
    ).join('')}</ul>`;

  if (user.role === 'inventory') {
    const index = indexVariants(products);
    const label = (m) => {
      const hit = index.get(String(m.variantId));
      return hit ? `${hit.product.name} ${hit.variant.size} / ${hit.variant.color}` : 'Variante';
    };
    const counts = { entry: 0, adjustment: 0, sale: 0 };
    movements.forEach((m) => (counts[m.type] += 1));
    el.innerHTML = `
      ${header}
      ${alertsBanner}
      <div class="grid2">
        <div class="stat"><div class="num">${counts.entry}</div><div class="muted">ingresos hoy</div></div>
        <div class="stat"><div class="num">${counts.sale}</div><div class="muted">salidas por venta hoy</div></div>
      </div>
      <div class="actions"><a class="btn" href="#/prenda-nueva">+ Prenda</a><a class="btn secondary" href="#/inventario">Inventario</a></div>
      <p class="section-title">Movimientos de hoy</p>
      ${
        movements.length
          ? `<ul class="list">${movements
              .slice(0, 8)
              .map(
                (m) => `<li><div class="row"><span>${esc(label(m))}</span><strong>${m.quantity > 0 ? '+' : ''}${m.quantity}</strong></div>
                <div class="muted small">${MOVEMENT_LABELS[m.type]} · ${esc(formatTime(m.createdAt))} · ${esc(m.createdByName)}</div></li>`,
              )
              .join('')}</ul>`
          : '<div class="empty">Aún no hay movimientos hoy.</div>'
      }`;
    return;
  }

  const ordersBanner = toReview.length
    ? `<a class="alert info row-link" href="#/pedidos"><span>📦 ${toReview.length} ${toReview.length === 1 ? 'pedido' : 'pedidos'} de la app por verificar</span><strong>Ver</strong></a>`
    : '';
  el.innerHTML = `
    ${header}
    ${salesBlock}
    <div class="actions"><a class="btn" href="#/nueva-venta">+ Nueva venta</a></div>
    ${ordersBanner}
    ${alertsBanner}
    ${channels}
    <p style="text-align:center"><a href="#/inventario">Consultar stock en Inventario</a></p>`;
}
