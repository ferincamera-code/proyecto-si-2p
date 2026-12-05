// P16 · Prenda (clienta): choose size, color and quantity (HU-07 C2 and C4, HU-08).
import { CATEGORY_LABELS } from '../core/catalog.js';
import { esc, money } from '../core/format.js';
import { addToCart, MAX_UNITS_PER_LINE } from '../core/orders.js';
import { loadCart, saveCart } from './cartStore.js';
import { availabilityBadge } from './shop.js';
import { errorBox, skeleton, thumb } from './ui.js';

export async function render(ctx) {
  const { el, api } = ctx;
  el.innerHTML = skeleton(4);
  let product;
  try {
    product = (await api.getCatalog()).find((p) => p.id === Number(ctx.param));
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!product) {
    el.innerHTML = errorBox('Esta prenda ya no está disponible.') + '<a class="btn secondary" href="#/catalogo">Ver catálogo</a>';
    return;
  }
  ctx.setHeader({ title: product.name, back: '#/catalogo' });
  let selected = null;
  let quantity = 1;
  const draw = () => {
    el.innerHTML = `
      ${thumb(product, true)}
      <div class="card" style="margin-top:12px">
        <div class="row"><h2 style="margin:0">${esc(product.name)}</h2><strong style="font-size:1.2rem">${money(product.price)}</strong></div>
        <p class="muted" style="margin:4px 0 0">${esc(CATEGORY_LABELS[product.category] || '')}</p>
      </div>
      <p class="label" id="var-label">Talla y color</p>
      <div class="chips" role="group" aria-labelledby="var-label">${product.variants
        .map((v) =>
          v.availability === 'sold_out'
            ? `<button type="button" class="chip" disabled aria-label="${esc(v.size)} / ${esc(v.color)}: agotado">${esc(v.size)} / ${esc(v.color)} · Agotado</button>`
            : `<button type="button" class="chip" data-v="${v.id}" aria-pressed="${selected === v.id}">${esc(v.size)} / ${esc(v.color)}${v.availability === 'last_units' ? ' · Últimas' : ''}</button>`,
        )
        .join('')}</div>
      ${selected ? `<p>${availabilityBadge(product.variants.find((v) => v.id === selected).availability)}</p>` : '<p class="muted small">Elige una talla y un color.</p>'}
      <div class="row" style="justify-content:flex-start;gap:14px;margin:12px 0">
        <span class="label" style="margin:0">Cantidad</span>
        <span class="qty"><button type="button" id="minus" aria-label="Menos">−</button><span aria-live="polite">${quantity}</span><button type="button" id="plus" aria-label="Más" ${quantity >= MAX_UNITS_PER_LINE ? 'disabled' : ''}>+</button></span>
      </div>
      <div id="msg"></div>
      <div class="sticky-action"><button class="btn" type="button" id="add" ${selected ? '' : 'disabled'}>Agregar al carrito</button></div>`;
    el.querySelectorAll('[data-v]').forEach((b) =>
      b.addEventListener('click', () => {
        selected = Number(b.dataset.v);
        draw();
      }),
    );
    el.querySelector('#minus').addEventListener('click', () => {
      quantity = Math.max(1, quantity - 1);
      draw();
    });
    el.querySelector('#plus').addEventListener('click', () => {
      quantity = Math.min(MAX_UNITS_PER_LINE, quantity + 1);
      draw();
    });
    el.querySelector('#add').addEventListener('click', () => {
      const v = product.variants.find((x) => x.id === selected);
      const cart = addToCart(loadCart(), {
        variantId: v.id, productId: product.id, productName: product.name, size: v.size, color: v.color, price: product.price,
      }, quantity);
      saveCart(cart);
      ctx.toast(`Agregado al carrito: ${product.name} ${v.size} / ${v.color}`);
      el.querySelector('#msg').innerHTML = '<div class="alert ok row-link"><span>Prenda agregada.</span><a href="#/carrito">Ver carrito</a></div>';
    });
  };
  draw();
}
