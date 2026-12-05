// P6 · Nueva venta and P7 · Aviso de posible duplicado (HU-06, HU-10, HU-11 C2, HU-15 C4).
// The draft is kept in sessionStorage, so an error or a lost connection never erases the form.
import { CHANNELS, CHANNEL_LABELS } from '../core/catalog.js';
import { esc, money, normalizeText, saleNumber } from '../core/format.js';
import { indexVariants, newRequestId, saleTotal, validateSale } from '../core/sales.js';
import { validatePhone } from '../core/validate.js';
import { errorBox, showDialog, skeleton, thumb } from './ui.js';

const DRAFT_KEY = 'marielisa-sale-draft';

function emptyDraft() {
  return { channel: '', lines: [], customerName: '', customerPhone: '', requestId: newRequestId(), search: '', openProduct: null };
}
function loadDraft() {
  try {
    return { ...emptyDraft(), ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') };
  } catch {
    return emptyDraft();
  }
}
function saveDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* private mode: the draft stays in memory */
  }
}

export async function render(ctx) {
  const { el, api } = ctx;
  el.innerHTML = skeleton(5);
  let products;
  try {
    products = (await api.listProducts()).filter((p) => p.active);
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const draft = loadDraft();
  let index = indexVariants(products);
  let submitting = false;
  let message = '';

  // Any change to the content of the sale is a new attempt: new request id (HU-10 C2).
  const changed = () => {
    draft.requestId = newRequestId();
    message = '';
    saveDraft(draft);
    draw();
  };

  function lineInfo(line) {
    const hit = index.get(String(line.variantId));
    return hit && { ...hit, unitPrice: Number(hit.product.price) };
  }

  function productsHtml() {
    const q = normalizeText(draft.search);
    const list = products.filter((p) => !q || normalizeText(p.name).includes(q)).slice(0, 8);
    if (!list.length) return '<div class="empty">No hay prendas con ese nombre.</div>';
    return `<ul class="list">${list
      .map((p) => {
        const open = draft.openProduct === p.id;
        const chips = open
          ? `<div class="chips" role="group" aria-label="Talla y color de ${esc(p.name)}">${p.variants
              .filter((v) => v.active !== false)
              .map((v) => {
                const inCart = draft.lines.find((l) => l.variantId === v.id)?.quantity || 0;
                const left = v.stock - inCart;
                // HU-06 C2: sold-out variants are shown as "Agotado" and cannot be selected.
                return v.stock <= 0
                  ? `<button type="button" class="chip" disabled aria-label="${esc(v.size)} / ${esc(v.color)}: agotado">${esc(v.size)}/${esc(v.color)} · Agotado</button>`
                  : `<button type="button" class="chip" data-add="${v.id}" ${left <= 0 ? 'disabled' : ''}>${esc(v.size)}/${esc(v.color)} (${v.stock})</button>`;
              })
              .join('')}</div>`
          : '';
        return `<li>
          <button type="button" class="row-link" data-open="${p.id}" style="width:100%;border:0;background:none;padding:0;text-align:left;cursor:pointer" aria-expanded="${open}">
            <span class="row" style="justify-content:flex-start;gap:10px">${thumb(p)}<span><strong>${esc(p.name)}</strong><br><span class="muted">${money(p.price)}</span></span></span>
            <span class="chevron" aria-hidden="true">${open ? '▾' : '▸'}</span>
          </button>${chips}</li>`;
      })
      .join('')}</ul>`;
  }

  function cartHtml() {
    if (!draft.lines.length) return '<p class="muted">Toca una prenda y luego su talla y color para agregarla.</p>';
    return `<ul class="list">${draft.lines
      .map((line) => {
        const info = lineInfo(line);
        if (!info) return '';
        const name = `${info.product.name} ${info.variant.size}/${info.variant.color}`;
        return `<li class="cart-line">
          <span class="name">${esc(name)}<br><span class="muted small">${money(info.unitPrice)} c/u</span></span>
          <span class="qty">
            <button type="button" data-dec="${line.variantId}" aria-label="Quitar una unidad de ${esc(name)}">−</button>
            <span aria-label="Cantidad">${line.quantity}</span>
            <button type="button" data-inc="${line.variantId}" aria-label="Agregar una unidad de ${esc(name)}" ${
              line.quantity >= info.variant.stock ? 'disabled' : ''
            }>+</button>
          </span>
          <strong>${money(info.unitPrice * line.quantity)}</strong>
        </li>`;
      })
      .join('')}</ul>`;
  }

  function total() {
    return saleTotal(draft.lines.map((l) => ({ quantity: l.quantity, unitPrice: lineInfo(l)?.unitPrice || 0 })));
  }

  function draw() {
    const phoneError = validatePhone(draft.customerPhone);
    el.innerHTML = `
      <form id="sale-form" novalidate>
        <p class="label" id="channel-label">Canal *</p>
        <div class="chips" role="group" aria-labelledby="channel-label">${CHANNELS.map(
          (ch) => `<button type="button" class="chip" data-channel="${ch}" aria-pressed="${draft.channel === ch}">${CHANNEL_LABELS[ch]}</button>`,
        ).join('')}</div>

        <div class="field" style="margin-top:12px">
          <label for="search">Prenda</label>
          <input id="search" type="search" placeholder="Buscar prenda…" value="${esc(draft.search)}" autocomplete="off">
        </div>
        <div id="products">${productsHtml()}</div>

        <p class="section-title">Prendas de la venta</p>
        <div id="cart">${cartHtml()}</div>

        <p class="section-title">Clienta (opcional)</p>
        <div class="grid2">
          <div class="field"><label for="cname">Nombre</label><input id="cname" maxlength="80" value="${esc(draft.customerName)}" autocomplete="off"></div>
          <div class="field"><label for="cphone">Celular</label><input id="cphone" inputmode="numeric" maxlength="10" placeholder="09…" value="${esc(draft.customerPhone)}" autocomplete="off" ${
            draft.customerPhone && phoneError ? 'aria-invalid="true"' : ''
          }>${draft.customerPhone && phoneError ? `<p class="error-text">${esc(phoneError)}</p>` : ''}</div>
        </div>

        <div class="card">
          <div class="row muted"><span>Pago</span><span>Transferencia</span></div>
          <div class="total-row"><span>Total</span><span id="total">${money(total())}</span></div>
        </div>
        <div id="msg">${message}</div>
        <div class="sticky-action"><button class="btn" type="submit" id="submit" ${submitting ? 'disabled' : ''}>${
          submitting ? 'Registrando…' : 'Registrar venta'
        }</button></div>
      </form>`;
    bind();
  }

  function bind() {
    el.querySelectorAll('[data-channel]').forEach((b) =>
      b.addEventListener('click', () => {
        draft.channel = b.dataset.channel;
        changed();
      }),
    );
    const search = el.querySelector('#search');
    search.addEventListener('input', () => {
      draft.search = search.value;
      saveDraft(draft);
      el.querySelector('#products').innerHTML = productsHtml();
      bindProducts();
    });
    bindProducts();
    el.querySelectorAll('[data-inc]').forEach((b) => b.addEventListener('click', () => addUnit(Number(b.dataset.inc), 1)));
    el.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => addUnit(Number(b.dataset.dec), -1)));
    const name = el.querySelector('#cname');
    const phone = el.querySelector('#cphone');
    name.addEventListener('change', () => {
      draft.customerName = name.value;
      draft.requestId = newRequestId();
      saveDraft(draft);
    });
    phone.addEventListener('change', () => {
      draft.customerPhone = phone.value.trim();
      changed();
    });
    el.querySelector('#sale-form').addEventListener('submit', (event) => {
      event.preventDefault();
      draft.customerName = name.value;
      draft.customerPhone = phone.value.trim();
      saveDraft(draft);
      submit(false);
    });
  }

  function bindProducts() {
    el.querySelectorAll('[data-open]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = Number(b.dataset.open);
        draft.openProduct = draft.openProduct === id ? null : id;
        saveDraft(draft);
        el.querySelector('#products').innerHTML = productsHtml();
        bindProducts();
      }),
    );
    el.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addUnit(Number(b.dataset.add), 1)));
  }

  function addUnit(variantId, delta) {
    const info = index.get(String(variantId));
    if (!info) return;
    let line = draft.lines.find((l) => l.variantId === variantId);
    if (!line) {
      if (delta < 0) return;
      line = { variantId, quantity: 0 };
      draft.lines.push(line);
    }
    line.quantity = Math.min(info.variant.stock, line.quantity + delta);
    draft.lines = draft.lines.filter((l) => l.quantity > 0);
    changed();
  }

  async function submit(forceDuplicate) {
    if (submitting) return; // HU-10 C2: second tap while saving does nothing
    const payload = {
      channel: draft.channel,
      items: draft.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      clientRequestId: draft.requestId,
      forceDuplicate,
    };
    try {
      validateSale(payload);
    } catch (error) {
      message = errorBox(error.message);
      draw();
      return;
    }
    submitting = true;
    message = '';
    draw();
    try {
      const result = await api.registerSale(payload);
      if (result.status === 'duplicate') {
        submitting = false;
        draw();
        await askDuplicate(result.duplicateOf);
        return;
      }
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      ctx.toast(`Venta ${saleNumber(result.saleId)} registrada · ${money(result.total)}`);
      ctx.go('ventas');
    } catch (error) {
      submitting = false;
      message = errorBox(await ctx.handleError(error));
      if (error.code === 'no_stock' || error.code === 'validation') {
        // Refresh the stock so the seller sees what is left (HU-06 C3).
        try {
          products = (await api.listProducts()).filter((p) => p.active);
          index = indexVariants(products);
        } catch {
          /* keep the previous data */
        }
      }
      if (ctx.isCurrent()) draw();
    }
  }

  // P7 · HU-10 C1 and C3
  async function askDuplicate(saleId) {
    let when = '';
    try {
      const recent = await api.listSales({ since: new Date(Date.now() - 60 * 60 * 1000) });
      const sale = recent.find((s) => s.id === saleId);
      if (sale) {
        const minutes = Math.max(0, Math.round((Date.now() - new Date(sale.createdAt)) / 60000));
        when = `, registrada hace ${minutes === 0 ? 'menos de 1 minuto' : minutes === 1 ? '1 minuto' : minutes + ' minutos'}`;
      }
    } catch {
      /* the dialog works without the time */
    }
    const choice = await showDialog({
      title: '¿Venta duplicada?',
      bodyHtml: `<p>Esta venta parece duplicada de la venta <strong>${saleNumber(saleId)}</strong>${esc(when)} con el mismo canal y las mismas prendas.</p>`,
      buttons: [
        { label: 'Cancelar', value: 'cancel', className: 'secondary' },
        { label: 'Registrar de todas formas', value: 'force' },
      ],
    });
    if (choice === 'force') submit(true);
  }

  draw();
}
