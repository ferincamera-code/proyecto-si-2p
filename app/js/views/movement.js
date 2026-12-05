// P10 · Movimiento de stock: entry or adjustment with a reason, and the history (HU-05).
import { MOVEMENT_LABELS } from '../core/catalog.js';
import { esc, formatDateTime } from '../core/format.js';
import { computeMovement } from '../core/stock.js';
import { errorBox, skeleton } from './ui.js';

export async function render(ctx) {
  const { el, api } = ctx;
  const variantId = Number(ctx.param);
  el.innerHTML = skeleton(4);
  let product, variant, movements;
  try {
    const products = await api.listProducts();
    product = products.find((p) => p.variants.some((v) => v.id === variantId));
    variant = product?.variants.find((v) => v.id === variantId);
    movements = variant ? await api.listMovements({ variantId }) : [];
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  if (!variant) {
    el.innerHTML = errorBox('Esta variante no existe.');
    return;
  }
  ctx.setHeader({ title: `${product.name} · ${variant.size}/${variant.color}`, back: `#/prenda/${product.id}` });
  let type = 'entry';

  el.innerHTML = `
    <div class="card row"><span>Stock actual</span><strong style="font-size:1.4rem" id="current">${variant.stock}</strong></div>
    <form id="mv-form" novalidate>
      <div class="chips" role="group" aria-label="Tipo de movimiento">
        <button type="button" class="chip" data-type="entry" aria-pressed="true">Ingreso</button>
        <button type="button" class="chip" data-type="adjustment" aria-pressed="false">Ajuste por conteo</button>
      </div>
      <div class="field">
        <label for="value" id="value-label">Cantidad que ingresa</label>
        <input id="value" inputmode="numeric" required autocomplete="off">
      </div>
      <div class="field">
        <label for="reason">Motivo *</label>
        <input id="reason" maxlength="120" required placeholder="Ingreso desde el taller" autocomplete="off">
      </div>
      <p class="muted">Stock después del movimiento: <strong id="after">—</strong></p>
      <div id="msg"></div>
      <button class="btn" type="submit">Guardar movimiento</button>
    </form>
    <p class="section-title">Historial de movimientos</p>
    ${
      movements.length
        ? `<ul class="list">${movements
            .map(
              (m) => `<li><div class="row"><span>${MOVEMENT_LABELS[m.type]}${m.reason ? ' · ' + esc(m.reason) : ''}</span><strong>${m.quantity > 0 ? '+' : ''}${m.quantity}</strong></div>
              <div class="muted small">${esc(formatDateTime(m.createdAt))} · ${esc(m.createdByName)} · queda ${m.stockAfter}</div></li>`,
            )
            .join('')}</ul>`
        : '<div class="empty">Sin movimientos todavía.</div>'
    }`;

  const form = el.querySelector('#mv-form');
  const after = el.querySelector('#after');
  const msg = el.querySelector('#msg');
  const preview = () => {
    try {
      after.textContent = computeMovement({ type, currentStock: variant.stock, value: form.value.value, reason: 'x' }).stockAfter;
    } catch {
      after.textContent = '—';
    }
  };
  el.querySelectorAll('[data-type]').forEach((b) =>
    b.addEventListener('click', () => {
      type = b.dataset.type;
      el.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      el.querySelector('#value-label').textContent = type === 'entry' ? 'Cantidad que ingresa' : 'Stock contado (unidades reales)';
      form.reason.placeholder = type === 'entry' ? 'Ingreso desde el taller' : 'Conteo físico';
      preview();
    }),
  );
  form.value.addEventListener('input', preview);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let result;
    try {
      result = computeMovement({ type, currentStock: variant.stock, value: form.value.value, reason: form.reason.value });
    } catch (error) {
      msg.innerHTML = errorBox(error.message);
      return;
    }
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    try {
      const saved = await api.adjustStock({ variantId, type, value: Number(form.value.value), reason: result.reason });
      ctx.toast(`Movimiento guardado. Stock: ${saved.stockAfter}`);
      ctx.go('prenda', product.id);
    } catch (error) {
      msg.innerHTML = errorBox(await ctx.handleError(error));
      button.disabled = false;
    }
  });
}
