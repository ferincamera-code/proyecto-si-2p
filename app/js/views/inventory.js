// P8 · Inventario: search and stock by size and color (HU-04, HU-05, HU-12).
import { CATEGORIES, CATEGORY_LABELS } from '../core/catalog.js';
import { esc, money, normalizeText } from '../core/format.js';
import { can } from '../core/roles.js';
import { stockStatus, totalStock } from '../core/stock.js';
import { emptyState, errorBox, skeleton, thumb } from './ui.js';

const filters = { q: '', category: 'all' };

export async function render(ctx) {
  const { el, api, state } = ctx;
  const canEdit = can(state.user, 'inventory.edit');
  el.innerHTML = skeleton(5);
  let products;
  try {
    products = await api.listProducts();
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const threshold = state.settings.lowStockThreshold;
  const usedCategories = CATEGORIES.filter((c) => products.some((p) => p.category === c && p.active));
  const hasInactive = products.some((p) => !p.active);

  el.innerHTML = `
    <div class="row" style="margin-bottom:8px">
      <div class="field" style="flex:1;margin:0"><label for="q" class="visually-hidden">Buscar prenda</label>
        <input id="q" type="search" placeholder="Buscar prenda…" value="${esc(filters.q)}" autocomplete="off"></div>
      ${canEdit ? '<a class="btn small" href="#/prenda-nueva">+ Prenda</a>' : ''}
    </div>
    <div class="chips" role="group" aria-label="Categoría">
      <button type="button" class="chip" data-cat="all" aria-pressed="${filters.category === 'all'}">Todas</button>
      ${usedCategories.map((c) => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${filters.category === c}">${CATEGORY_LABELS[c]}</button>`).join('')}
      ${hasInactive ? `<button type="button" class="chip" data-cat="inactive" aria-pressed="${filters.category === 'inactive'}">Desactivadas</button>` : ''}
    </div>
    <p class="muted small">⚠ = ${threshold} o menos · ✕ = agotado${canEdit ? '' : ' · Solo consulta'}</p>
    <div id="list"></div>`;

  const listEl = el.querySelector('#list');
  const draw = () => {
    const q = normalizeText(filters.q);
    const list = products.filter((p) => {
      if (filters.category === 'inactive') return !p.active;
      if (!p.active) return false;
      if (filters.category !== 'all' && p.category !== filters.category) return false;
      return !q || normalizeText(p.name).includes(q);
    });
    if (!list.length) {
      listEl.innerHTML = products.length
        ? emptyState('No hay prendas con esos filtros')
        : emptyState('Aún no hay prendas registradas', canEdit ? '<a class="btn" href="#/prenda-nueva">+ Registrar la primera prenda</a>' : '');
      return;
    }
    listEl.innerHTML = `<ul class="list">${list
      .map((p) => {
        const variants = p.variants
          .filter((v) => v.active !== false)
          .map((v) => {
            const st = stockStatus(v.stock, threshold);
            const mark = st === 'out' ? ' ✕' : st === 'low' ? ' ⚠' : '';
            return `<span class="${st === 'ok' ? '' : st}">${esc(v.size)}/${esc(v.color)}:${v.stock}${mark}</span>`;
          })
          .join(' · ');
        return `<li><a class="row" href="#/prenda/${p.id}">
          <span class="row" style="justify-content:flex-start;gap:10px;min-width:0">${thumb(p)}
            <span style="min-width:0"><strong>${esc(p.name)}</strong> · ${money(p.price)} <span class="muted small">(${totalStock(p)} u.)</span>
            <div class="variants-line">${variants || 'Sin variantes'}</div></span></span>
          <span class="chevron" aria-hidden="true">›</span></a></li>`;
      })
      .join('')}</ul>`;
  };
  draw();
  el.querySelector('#q').addEventListener('input', (e) => {
    filters.q = e.target.value;
    draw();
  });
  el.querySelectorAll('[data-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      filters.category = b.dataset.cat;
      el.querySelectorAll('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    }),
  );
}
