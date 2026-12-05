// Product detail: variants with their stock; edit and stock actions for admin and inventory (HU-04, HU-05).
import { CATEGORY_LABELS } from '../core/catalog.js';
import { esc, money } from '../core/format.js';
import { can } from '../core/roles.js';
import { stockStatus, totalStock } from '../core/stock.js';
import { errorBox, skeleton, thumb } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  const id = Number(ctx.param);
  const canEdit = can(state.user, 'inventory.edit');
  el.innerHTML = skeleton(4);
  let product;
  try {
    product = (await api.listProducts()).find((p) => p.id === id);
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!product) {
    el.innerHTML = errorBox('Esta prenda no existe.') + '<a class="btn secondary" href="#/inventario">Volver al inventario</a>';
    return;
  }
  ctx.setHeader({ title: product.name, back: '#/inventario' });
  const threshold = state.settings.lowStockThreshold;
  const badge = (stock) => {
    const st = stockStatus(stock, threshold);
    return st === 'out' ? '<span class="badge danger">Agotado</span>' : st === 'low' ? '<span class="badge warn">Bajo</span>' : '';
  };
  el.innerHTML = `
    ${thumb(product, true)}
    <div class="card" style="margin-top:12px">
      <div class="row"><h2 style="margin:0">${esc(product.name)}</h2><strong>${money(product.price)}</strong></div>
      <p class="muted" style="margin:6px 0 0">${esc(CATEGORY_LABELS[product.category] || product.category)} · ${totalStock(product)} unidades
        ${product.active ? '' : ' · <span class="badge danger">Desactivada</span>'}</p>
    </div>
    <p class="section-title">Stock por talla y color</p>
    <div class="card" style="padding:4px 10px;overflow-x:auto">
      <table class="variants">
        <thead><tr><th>Talla</th><th>Color</th><th class="right">Stock</th><th></th>${canEdit ? '<th></th>' : ''}</tr></thead>
        <tbody>${product.variants
          .filter((v) => v.active !== false)
          .map(
            (v) => `<tr><td>${esc(v.size)}</td><td>${esc(v.color)}</td><td class="num">${v.stock}</td><td>${badge(v.stock)}</td>
              ${canEdit ? `<td class="right"><a class="btn secondary small" href="#/movimiento/${v.id}" aria-label="Ingreso o ajuste de ${esc(v.size)} / ${esc(v.color)}">± Stock</a></td>` : ''}</tr>`,
          )
          .join('')}</tbody>
      </table>
    </div>
    ${canEdit ? `<div class="actions"><a class="btn secondary" href="#/prenda-editar/${product.id}">Editar prenda</a></div>` : '<p class="muted">Solo consulta.</p>'}`;
}
