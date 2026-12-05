// P20 · Mi cuenta (HU-15, HU-16): my data, the policy, logout and deleting the account.
import { esc } from '../core/format.js';
import { errorBox, skeleton } from './ui.js';
import { clearCart } from './cartStore.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  el.innerHTML = skeleton(3);
  let profile = null;
  try {
    profile = await api.getMyCustomerProfile();
  } catch (error) {
    el.innerHTML = errorBox(await ctx.handleError(error), true);
    el.querySelector('[data-retry]')?.addEventListener('click', () => render(ctx));
    return;
  }
  const user = state.user;
  const masked = profile?.cedula ? '••••••' + String(profile.cedula).slice(-4) : 'No registrada';
  el.innerHTML = `
    <div class="card">
      <strong>${esc(user.fullName)}</strong><br><span class="muted">${esc(user.email)}</span>
      <div class="row" style="margin-top:8px"><span class="muted">Celular</span><span>${esc(profile?.phone || '—')}</span></div>
      <div class="row"><span class="muted">Cédula</span><span>${esc(masked)}</span></div>
      ${profile?.address ? `<div class="row"><span class="muted">Dirección</span><span class="right small">${esc(profile.address)}</span></div>` : ''}
    </div>
    <ul class="list">
      <li><a class="row" href="#/mis-pedidos"><span>Mis pedidos</span><span class="chevron">›</span></a></li>
      <li><a class="row" href="privacidad.html"><span>Política de privacidad</span><span class="chevron">›</span></a></li>
      <li><a class="row" href="#/cambiar-contrasena"><span>Cambiar contraseña</span><span class="chevron">›</span></a></li>
    </ul>
    <div class="actions"><button class="btn secondary" type="button" id="logout">Cerrar sesión</button></div>
    <div class="card" style="margin-top:24px">
      <h2>Eliminar mi cuenta</h2>
      <p class="muted small">Se borran tu nombre, cédula, correo, celular, direcciones y comprobantes. Tus compras se conservan sin datos personales.</p>
      <div class="field"><label for="confirm-text">Escribe ELIMINAR para confirmar</label><input id="confirm-text" autocomplete="off" autocapitalize="characters"></div>
      <div id="msg"></div>
      <button class="btn danger" type="button" id="delete" disabled>Confirmar</button>
    </div>`;
  el.querySelector('#logout').addEventListener('click', ctx.logout);
  const input = el.querySelector('#confirm-text');
  const button = el.querySelector('#delete');
  // HU-16 C4: the button stays disabled until ELIMINAR is typed exactly.
  input.addEventListener('input', () => (button.disabled = input.value.trim() !== 'ELIMINAR'));
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Eliminando…';
    try {
      await api.deleteMyAccount();
      clearCart();
      ctx.state.user = null;
      ctx.toast('Tu cuenta fue eliminada');
      ctx.go('catalogo');
    } catch (error) {
      el.querySelector('#msg').innerHTML = errorBox(await ctx.handleError(error));
      button.textContent = 'Confirmar';
      button.disabled = input.value.trim() !== 'ELIMINAR';
    }
  });
}
