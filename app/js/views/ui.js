// Small interface helpers shared by the screens.
import { esc } from '../core/format.js';

export function skeleton(rows = 3) {
  return `<div aria-busy="true" aria-label="Cargando">${'<div class="skeleton"></div>'.repeat(rows)}</div>`;
}

export function emptyState(text, actionHtml = '') {
  return `<div class="empty"><p>${esc(text)}</p>${actionHtml}</div>`;
}

export function errorBox(message, retry = false) {
  return `<div class="alert error" role="alert">${esc(message)}${
    retry ? ' <button class="btn ghost small" data-retry type="button">Reintentar</button>' : ''
  }</div>`;
}

export function initials(name) {
  return esc(
    String(name || '?')
      .replace(/<[^>]*>/g, ' ')
      .split(' ')
      .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join(''),
  );
}

export function thumb(product, big = false) {
  const cls = big ? 'thumb big' : 'thumb';
  if (product.photoUrl) {
    return `<img class="${cls}" src="${esc(product.photoUrl)}" alt="Foto de ${esc(product.name)}" loading="lazy">`;
  }
  return `<div class="${cls}" aria-hidden="true">${initials(product.name)}</div>`;
}

let toastTimer;
export function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 3500);
}

/**
 * Modal dialog. buttons: [{ label, value, className }]. Resolves with the value of the button
 * pressed (or null when closed with Escape).
 */
export function showDialog({ title, bodyHtml, buttons }) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'dialog-backdrop';
    backdrop.innerHTML = `
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
        <h2 id="dlg-title">${esc(title)}</h2>
        <div>${bodyHtml}</div>
        <div class="stack" style="margin-top:16px">
          ${buttons.map((b, i) => `<button type="button" class="btn ${b.className || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}
        </div>
      </div>`;
    const close = (value) => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      resolve(value);
    };
    const onKey = (e) => e.key === 'Escape' && close(null);
    backdrop.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-i]');
      if (btn) close(buttons[Number(btn.dataset.i)].value);
    });
    document.addEventListener('keydown', onKey);
    document.body.append(backdrop);
    backdrop.querySelector('button')?.focus();
  });
}

/** Sets aria-invalid and the error text under a field. */
export function setFieldError(input, message) {
  const field = input.closest('.field');
  field?.querySelector('.error-text')?.remove();
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'error-text';
    p.id = `${input.id}-error`;
    p.textContent = message;
    field?.append(p);
    input.setAttribute('aria-describedby', p.id);
  } else {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

/** Resizes a photo before uploading it (max side `max` px, JPEG). Returns { blob, dataUrl }. */
export async function resizeImage(file, max = 640, quality = 0.78) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('image'));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const g = canvas.getContext('2d');
    g.fillStyle = '#ffffff'; // transparent PNGs would turn black in JPEG
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    return { blob, dataUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
}
