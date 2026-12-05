// P1 · Inicio de sesión (HU-01, HU-15: link to the public privacy policy).
import { esc } from '../core/format.js';
import { DEMO_PASSWORD, DEMO_USERS } from '../services/seed.js';
import { ROLE_LABELS } from '../core/catalog.js';

export async function render(ctx) {
  const { el, api } = ctx;
  const demo = api.mode === 'demo';
  el.innerHTML = `
    <div class="brand-hero">
      <div class="brand-mark" aria-hidden="true">M</div>
      <h1>Marielisa</h1>
      <p class="muted">Taller de Modas</p>
    </div>
    <form id="login-form" novalidate>
      <div class="field">
        <label for="email">Correo</label>
        <input id="email" name="email" type="email" autocomplete="username" inputmode="email" required placeholder="nombre@correo.com">
      </div>
      <div class="field">
        <label for="password">Contraseña</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>
      </div>
      <div id="login-error"></div>
      <button class="btn" type="submit">Ingresar</button>
    </form>
    <p style="text-align:center;margin-top:14px"><a href="#/recuperar">¿Olvidaste tu contraseña?</a></p>
    <div class="actions"><a class="btn secondary" href="#/registro">Crear cuenta de clienta</a></div>
    <p style="text-align:center"><a href="#/catalogo">Ver el catálogo sin iniciar sesión</a></p>
    ${
      demo
        ? `<div class="demo-box">
            <strong>Modo demostración.</strong> Datos ficticios guardados solo en este navegador. Toca un perfil para llenar el correo (contraseña <code>${esc(DEMO_PASSWORD)}</code>):
            <div class="chips">${DEMO_USERS.map(
              (u) => `<button type="button" class="chip" data-email="${esc(u.email)}">${esc(ROLE_LABELS[u.role])}${u.id.endsWith('2') ? ' 2' : ''}</button>`,
            ).join('')}</div>
          </div>`
        : ''
    }
    <p style="text-align:center;margin-top:28px"><a href="privacidad.html">Política de privacidad</a></p>`;

  const form = el.querySelector('#login-form');
  const errorBox = el.querySelector('#login-error');
  el.querySelectorAll('[data-email]').forEach((b) =>
    b.addEventListener('click', () => {
      form.email.value = b.dataset.email;
      form.password.value = DEMO_PASSWORD;
      form.querySelector('button[type=submit]').focus();
    }),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.innerHTML = '';
    const email = form.email.value.trim();
    const password = form.password.value;
    if (!email || !password) {
      errorBox.innerHTML = '<div class="alert error" role="alert">Escribe tu correo y tu contraseña</div>';
      return;
    }
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    button.textContent = 'Ingresando…';
    try {
      await api.login(email, password);
      await ctx.onLogin();
    } catch (error) {
      errorBox.innerHTML = `<div class="alert error" role="alert">${esc(error.message)}</div>`;
      button.disabled = false;
      button.textContent = 'Ingresar';
    }
  });
}
