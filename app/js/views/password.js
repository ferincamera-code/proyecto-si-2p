// New password after the recovery link (HU-01 C4) and "Cambiar contraseña" from Más.
import { esc } from '../core/format.js';

export async function render(ctx) {
  const { el, api } = ctx;
  const recovery = ctx.route === 'nueva-contrasena';
  el.innerHTML = `
    <form id="pw-form" novalidate>
      <p>${recovery ? 'Crea tu nueva contraseña.' : 'Escribe tu nueva contraseña.'}</p>
      <div class="field">
        <label for="pw1">Nueva contraseña</label>
        <input id="pw1" type="password" autocomplete="new-password" minlength="8" required>
        <p class="hint">Mínimo 8 caracteres.</p>
      </div>
      <div class="field">
        <label for="pw2">Repite la contraseña</label>
        <input id="pw2" type="password" autocomplete="new-password" required>
      </div>
      <div id="msg"></div>
      <button class="btn" type="submit">Guardar contraseña</button>
    </form>`;
  const form = el.querySelector('#pw-form');
  const msg = el.querySelector('#msg');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const a = form.pw1.value;
    const b = form.pw2.value;
    if (a.length < 8) return (msg.innerHTML = '<div class="alert error" role="alert">La contraseña debe tener al menos 8 caracteres</div>');
    if (a !== b) return (msg.innerHTML = '<div class="alert error" role="alert">Las contraseñas no coinciden</div>');
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api.updatePassword(a);
      ctx.toast('Contraseña actualizada');
      await ctx.refreshUser();
      ctx.go(ctx.state.user ? 'mas' : 'login');
    } catch (error) {
      msg.innerHTML = `<div class="alert error" role="alert">${esc(await ctx.handleError(error))}</div>`;
      button.disabled = false;
    }
  });
}
