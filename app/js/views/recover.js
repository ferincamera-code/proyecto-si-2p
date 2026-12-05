// P2 · Recuperar contraseña (HU-01 C4).
import { esc } from '../core/format.js';

export async function render(ctx) {
  const { el, api } = ctx;
  ctx.setHeader({ title: 'Recuperar contraseña', back: '#/login' });
  el.innerHTML = `
    <p>Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>
    <form id="recover-form" novalidate>
      <div class="field">
        <label for="email">Correo</label>
        <input id="email" type="email" autocomplete="email" inputmode="email" required placeholder="nombre@correo.com">
      </div>
      <button class="btn" type="submit">Enviar enlace</button>
    </form>
    <div id="msg"></div>
    <p style="text-align:center"><a href="#/login">Volver a iniciar sesión</a></p>`;
  const form = el.querySelector('#recover-form');
  const msg = el.querySelector('#msg');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.innerHTML = '<div class="alert error" role="alert">Escribe un correo válido</div>';
      return;
    }
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api.requestPasswordReset(email);
      msg.innerHTML = `<div class="alert ok" role="status">✓ Si el correo está registrado, recibirás el enlace en unos minutos.${
        api.mode === 'demo' ? ' <br><small>(Modo demostración: no se envían correos.)</small>' : ''
      }</div>`;
    } catch (error) {
      msg.innerHTML = `<div class="alert error" role="alert">${esc(error.message)}</div>`;
    } finally {
      button.disabled = false;
    }
  });
}
