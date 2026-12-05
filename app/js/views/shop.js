// P15 · Catálogo (HU-07): photos, price and availability, never the exact stock.
import { AVAILABILITY_LABELS, CATEGORY_LABELS } from '../core/catalog.js';
import { esc, money } from '../core/format.js';
import { catalogFacets, filterCatalog, productAvailability } from '../core/orders.js';
import { emptyState, errorBox, skeleton, thumb } from './ui.js';

const filters = { category: '', size: '', color: '', query: '' };
const BADGE = { available: 'ok', last_units: 'warn', sold_out: 'danger' };

export function availabilityBadge(state, soldOutLabel = 'Agotada') {
  const label = state === 'sold_out' ? soldOutLabel : AVAILABILITY_LABELS[state];
  return `<span class="badge ${BADGE[state]}">${esc(label)}</span>`;
}

export async function render(ctx) {
  const { el, api, state } = ctx;
  el.innerHTML = skeleton(4);
  let products;
  try {
    products = await api.getCatalog();
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const { sizes, colors, categories } = catalogFacets(products);
  const chip = (kind, value, label) =>
    `<button type="button" class="chip" data-${kind}="${esc(value)}" aria-pressed="${filters[kind] === value}">${esc(label)}</button>`;
  el.innerHTML = `
    ${
      !state.user
        ? `<div class="alert info row-link"><span>¿Ya tienes cuenta? Ingresa para comprar y ver tus pedidos.</span><a href="#/login">Ingresar</a></div>`
        : ''
    }
    ${api.mode === 'demo' ? '<p class="muted small">Modo demostración: prendas y fotos de Marielisa; precios, tallas y stock de ejemplo.</p>' : ''}
    <div class="field" style="margin-bottom:6px"><label for="q" class="visually-hidden">Buscar prenda</label>
      <input id="q" type="search" placeholder="Buscar prenda…" value="${esc(filters.query)}" autocomplete="off"></div>
    <div class="chips" role="group" aria-label="Categoría">${chip('category', '', 'Todo')}${categories.map((c) => chip('category', c, CATEGORY_LABELS[c] || c)).join('')}</div>
    <div class="chips" role="group" aria-label="Talla">${sizes.map((s) => chip('size', s, s)).join('')}</div>
    <div class="chips" role="group" aria-label="Color">${colors.map((c) => chip('color', c, c)).join('')}</div>
    <div id="grid"></div>`;

  const grid = el.querySelector('#grid');
  const draw = () => {
    const list = filterCatalog(products, filters);
    if (!list.length) {
      // HU-07 C3
      grid.innerHTML = emptyState(products.length ? 'No hay prendas con esos filtros' : 'Pronto tendremos prendas disponibles',
        products.length ? '<button type="button" class="btn secondary" id="clear">Quitar filtros</button>' : '');
      grid.querySelector('#clear')?.addEventListener('click', () => {
        Object.assign(filters, { category: '', size: '', color: '', query: '' });
        render(ctx);
      });
      return;
    }
    grid.innerHTML = `<ul class="shop-grid">${list
      .map((p) => {
        const st = productAvailability(p);
        return `<li><a class="shop-card" href="#/tienda-prenda/${p.id}">
          ${thumb(p, true)}
          <span class="shop-name">${esc(p.name)}</span>
          <span class="row"><strong>${money(p.price)}</strong>${availabilityBadge(st)}</span>
        </a></li>`;
      })
      .join('')}</ul>`;
  };
  draw();
  el.querySelector('#q').addEventListener('input', (e) => {
    filters.query = e.target.value;
    draw();
  });
  for (const kind of ['category', 'size', 'color']) {
    el.querySelectorAll(`[data-${kind}]`).forEach((b) =>
      b.addEventListener('click', () => {
        const value = b.dataset[kind];
        filters[kind] = filters[kind] === value && kind !== 'category' ? '' : value;
        el.querySelectorAll(`[data-${kind}]`).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset[kind] === filters[kind])));
        draw();
      }),
    );
  }
}
