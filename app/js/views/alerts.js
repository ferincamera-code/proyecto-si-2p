// P11 · Alertas de stock (HU-12): variants at or under the limit, sold-out ones sold recently first.
import { esc } from '../core/format.js';
import { lowStockAlerts } from '../core/stock.js';
import { periodStart } from '../core/sales.js';
import { emptyState, errorBox, skeleton } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  const threshold = state.settings.lowStockThreshold;
  el.innerHTML = skeleton(5);
  let alerts;
  try {
    const [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart('last30') })]);
    alerts = lowStockAlerts({ products, sales, threshold });
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  el.innerHTML = `
    <div class="row"><p class="muted" style="margin:0">Límite: ${threshold} unidades o menos</p><span class="badge">${alerts.length}</span></div>
    ${
      alerts.length
        ? `<ul class="list" style="margin-top:10px">${alerts
            .map(
              (a) => `<li><a class="row" href="#/movimiento/${a.variantId}" aria-label="Reponer ${esc(a.productName)} ${esc(a.size)} / ${esc(a.color)}">
                <span><strong>${esc(a.productName)} ${esc(a.size)}/${esc(a.color)}</strong>
                ${a.soldOut ? `<br><span class="badge danger">Agotada</span>${a.soldRecently ? ' <span class="muted small">se vendió en los últimos 30 días</span>' : ''}` : ''}</span>
                <span class="strong" style="font-size:1.2rem">${a.stock}</span></a></li>`,
            )
            .join('')}</ul>
          <p class="muted small">Toca una alerta para registrar un ingreso.</p>`
        : `<div style="margin-top:10px">${emptyState('Todo el stock está sobre el límite')}</div>`
    }`;
}
