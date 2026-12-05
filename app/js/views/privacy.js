// P3 · Política de privacidad (HU-15). The text lives in privacidad.html, which is public; here it is
// shown inside the app and, on the first login of a staff member, it must be accepted (C2).
import { esc, formatDateTime } from '../core/format.js';
import { skeleton } from './ui.js';

async function loadPolicyHtml() {
  const res = await fetch('privacidad.html', { cache: 'no-cache' });
  if (!res.ok) throw new Error('policy');
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  return doc.querySelector('#policy')?.innerHTML || '';
}

export async function render(ctx) {
  const { el, api, state } = ctx;
  const accepting = ctx.route === 'aceptar-politica';
  const version = state.settings?.privacyVersion || '1.0';
  el.innerHTML = skeleton(4);
  let html;
  try {
    html = await loadPolicyHtml();
  } catch {
    el.innerHTML = `<div class="alert error" role="alert">No se pudo cargar la política. <a href="privacidad.html">Ábrela aquí</a>.</div>`;
    return;
  }
  const user = state.user;
  el.innerHTML = `
    <div class="row"><span class="muted">Versión ${esc(version)}</span>
      ${!accepting && user?.privacyAcceptedAt ? `<span class="badge ok">Aceptada el ${esc(formatDateTime(user.privacyAcceptedAt))}</span>` : ''}
    </div>
    <article class="card policy">${html}</article>
    ${
      accepting
        ? `<div class="card">
            <label class="check"><input type="checkbox" id="accept"> <span>He leído y acepto la política de privacidad (versión ${esc(version)}).</span></label>
            <div id="msg"></div>
            <div class="actions"><button class="btn" type="button" id="continue" disabled>Aceptar y continuar</button></div>
            <button class="btn ghost" type="button" id="out">Cerrar sesión</button>
          </div>`
        : ''
    }`;
  if (!accepting) return;
  const checkbox = el.querySelector('#accept');
  const button = el.querySelector('#continue');
  checkbox.addEventListener('change', () => (button.disabled = !checkbox.checked));
  el.querySelector('#out').addEventListener('click', ctx.logout);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await api.acceptPrivacy(version);
      await ctx.onLogin();
    } catch (error) {
      el.querySelector('#msg').innerHTML = `<div class="alert error" role="alert">${esc(await ctx.handleError(error))}</div>`;
      button.disabled = false;
    }
  });
}
