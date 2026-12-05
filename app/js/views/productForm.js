// P9 · Prenda (nueva o editar): name, category, price, photo and size × color variants (HU-04).
// Products are never deleted, only deactivated (C4), so their sales history is kept.
import { CATEGORIES, CATEGORY_LABELS, SIZE_SUGGESTIONS } from '../core/catalog.js';
import { esc } from '../core/format.js';
import { combineVariants, normalizeColor, normalizeSize, validateProduct, variantKey } from '../core/validate.js';
import { errorBox, resizeImage, setFieldError, skeleton, thumb } from './ui.js';

const MAX_PHOTO_MB = 10;

export async function render(ctx) {
  const { el, api } = ctx;
  const editing = ctx.route === 'prenda-editar';
  let product = null;
  if (editing) {
    el.innerHTML = skeleton(5);
    try {
      product = (await api.listProducts()).find((p) => p.id === Number(ctx.param));
    } catch (error) {
      el.innerHTML = errorBox(await ctx.handleError(error));
      return;
    }
    if (!product) {
      el.innerHTML = errorBox('Esta prenda no existe.');
      return;
    }
    ctx.setHeader({ title: 'Editar prenda', back: `#/prenda/${product.id}` });
  }
  const existing = product ? product.variants : [];
  const state = {
    sizes: product ? [...new Set(existing.map((v) => v.size))] : [],
    colors: product ? [...new Set(existing.map((v) => v.color))] : [],
    photo: null,
    preview: product?.photoUrl || '',
  };
  const existingKeys = new Set(existing.map((v) => variantKey(v.size, v.color)));
  const newVariants = () => combineVariants(state.sizes, state.colors).filter((v) => !existingKeys.has(variantKey(v.size, v.color)));

  el.innerHTML = `
    <form id="product-form" novalidate>
      <div class="field">
        <span class="label">Foto</span>
        <div id="preview" style="margin-bottom:8px">${state.preview ? `<img class="thumb big" src="${esc(state.preview)}" alt="Foto de la prenda">` : thumb({ name: product?.name || '+' }, true)}</div>
        <input id="photo" class="visually-hidden" type="file" accept="image/*">
        <label for="photo" class="btn secondary small" style="cursor:pointer">📷 Tomar o elegir foto</label>
        <p class="hint">Opcional. Se reduce automáticamente antes de guardarla.</p>
      </div>
      <div class="field">
        <label for="name">Nombre *</label>
        <input id="name" maxlength="80" required value="${esc(product?.name || '')}" placeholder="Ej.: Vestido Amelie">
      </div>
      <div class="grid2">
        <div class="field">
          <label for="category">Categoría *</label>
          <select id="category" required>
            <option value="">Elige…</option>
            ${CATEGORIES.map((c) => `<option value="${c}" ${product?.category === c ? 'selected' : ''}>${CATEGORY_LABELS[c]}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="price">Precio (USD) *</label>
          <input id="price" inputmode="decimal" required value="${product ? esc(String(product.price).replace('.', ',')) : ''}" placeholder="80,00">
        </div>
      </div>

      <p class="label" id="sizes-label">Tallas</p>
      <div class="chips" id="sizes" role="group" aria-labelledby="sizes-label"></div>
      <div class="inline-form"><label for="new-size" class="visually-hidden">Otra talla</label><input class="input" id="new-size" maxlength="10" placeholder="Otra talla"><button class="btn small secondary" type="button" id="add-size">Agregar</button></div>

      <p class="label" id="colors-label" style="margin-top:14px">Colores</p>
      <div class="chips" id="colors" role="group" aria-labelledby="colors-label"></div>
      <div class="inline-form"><label for="new-color" class="visually-hidden">Nuevo color</label><input class="input" id="new-color" maxlength="30" placeholder="Ej.: Negro"><button class="btn small secondary" type="button" id="add-color">+ color</button></div>

      <p class="muted" id="variants-summary" style="margin-top:12px"></p>
      <div id="msg"></div>
      <div class="sticky-action"><button class="btn" type="submit" id="save">${editing ? 'Guardar cambios' : 'Guardar'}</button></div>
      ${
        editing
          ? `<div class="card" style="margin-top:18px">
              <p class="muted" style="margin-top:0">Las prendas no se eliminan: al desactivarla deja de aparecer en "Nueva venta" y se conserva su historial de ventas.</p>
              <button class="btn ${product.active ? 'danger' : 'secondary'}" type="button" id="toggle-active">${product.active ? 'Desactivar prenda' : 'Activar prenda'}</button>
            </div>`
          : ''
      }
    </form>`;

  const form = el.querySelector('#product-form');
  const nameInput = el.querySelector('#name');
  const msg = el.querySelector('#msg');

  function drawChips() {
    const sizeOptions = [...new Set([...SIZE_SUGGESTIONS.map(normalizeSize), ...state.sizes])];
    el.querySelector('#sizes').innerHTML = sizeOptions
      .map((s) => {
        const locked = existing.some((v) => v.size === s);
        return `<button type="button" class="chip" data-size="${esc(s)}" aria-pressed="${state.sizes.includes(s)}" ${locked ? 'disabled title="Ya tiene variantes guardadas"' : ''} style="${locked ? 'text-decoration:none' : ''}">${esc(s)}</button>`;
      })
      .join('');
    el.querySelector('#colors').innerHTML = state.colors.length
      ? state.colors
          .map((c) => {
            const locked = existing.some((v) => v.color === c);
            return `<button type="button" class="chip" aria-pressed="true" data-color="${esc(c)}" ${locked ? 'disabled style="text-decoration:none"' : ''} aria-label="${locked ? esc(c) : 'Quitar ' + esc(c)}">${esc(c)}${locked ? '' : ' ✕'}</button>`;
          })
          .join('')
      : '<span class="muted small">Aún no hay colores.</span>';
    const n = newVariants().length;
    el.querySelector('#variants-summary').textContent = editing
      ? `${existing.length} variantes guardadas${n ? ` · se agregarán ${n} nuevas con stock 0` : ''}`
      : `Se crearán ${n} ${n === 1 ? 'variante' : 'variantes'} con stock 0`;
    el.querySelectorAll('[data-size]:not([disabled])').forEach((b) =>
      b.addEventListener('click', () => {
        const s = b.dataset.size;
        state.sizes = state.sizes.includes(s) ? state.sizes.filter((x) => x !== s) : [...state.sizes, s];
        drawChips();
      }),
    );
    el.querySelectorAll('[data-color]:not([disabled])').forEach((b) =>
      b.addEventListener('click', () => {
        state.colors = state.colors.filter((x) => x !== b.dataset.color);
        drawChips();
      }),
    );
  }
  drawChips();

  el.querySelector('#add-size').addEventListener('click', () => {
    const input = el.querySelector('#new-size');
    const s = normalizeSize(input.value);
    if (!s) return;
    if (!state.sizes.includes(s)) state.sizes.push(s);
    input.value = '';
    drawChips();
  });
  const addColor = () => {
    const input = el.querySelector('#new-color');
    const c = normalizeColor(input.value);
    if (!c) return;
    if (state.colors.some((x) => x.toLowerCase() === c.toLowerCase())) {
      // HU-04 C3
      const size = state.sizes[0] ? state.sizes.join(', ') : '—';
      msg.innerHTML = errorBox(`La variante ${size} / ${c} ya existe`);
      return;
    }
    msg.innerHTML = '';
    state.colors.push(c);
    input.value = '';
    drawChips();
  };
  el.querySelector('#add-color').addEventListener('click', addColor);
  el.querySelector('#new-color').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addColor();
    }
  });

  el.querySelector('#photo').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_PHOTO_MB * 1024 * 1024) {
      msg.innerHTML = errorBox(`Sube una imagen de hasta ${MAX_PHOTO_MB} MB`);
      e.target.value = '';
      return;
    }
    try {
      state.photo = await resizeImage(file);
      el.querySelector('#preview').innerHTML = `<img class="thumb big" src="${state.photo.dataUrl}" alt="Vista previa de la foto">`;
      msg.innerHTML = '';
    } catch {
      msg.innerHTML = errorBox('No se pudo leer la imagen');
    }
  });

  async function save(active) {
    const input = {
      id: product?.id,
      name: nameInput.value,
      category: form.category.value,
      price: form.price.value,
      active,
      newVariants: newVariants(),
      photo: state.photo,
    };
    const errors = validateProduct(input, existing);
    setFieldError(nameInput, errors.name);
    setFieldError(form.category, errors.category);
    setFieldError(form.price, errors.price);
    if (Object.keys(errors).length) {
      msg.innerHTML = errorBox(errors.price || errors.variants || errors.name || errors.category);
      return;
    }
    const buttons = el.querySelectorAll('button');
    buttons.forEach((b) => (b.disabled = true));
    try {
      const saved = await api.saveProduct(input);
      ctx.toast(editing ? 'Cambios guardados' : 'Prenda registrada');
      ctx.go('prenda', saved?.id ?? product?.id);
    } catch (error) {
      msg.innerHTML = errorBox(await ctx.handleError(error));
      buttons.forEach((b) => (b.disabled = false));
      drawChips();
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    save(product ? product.active : true);
  });
  el.querySelector('#toggle-active')?.addEventListener('click', () => save(!product.active));
}
