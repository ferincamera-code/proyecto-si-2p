// P14 · Crear cuenta (HU-02, HU-15): the account is created as "clienta" and accepts the policy.
import { esc } from '../core/format.js';
import { validateRegistration } from '../core/validate.js';
import { errorBox, setFieldError } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  ctx.setHeader({ title: 'Crear cuenta', back: '#/catalogo' });
  el.innerHTML = `
    <p>Crea tu cuenta para comprar desde la app, subir tu comprobante y seguir tus pedidos.</p>
    <form id="reg-form" novalidate>
      <div class="field"><label for="fullName">Nombre y apellido *</label><input id="fullName" autocomplete="name" maxlength="80" required></div>
      <div class="field"><label for="email">Correo *</label><input id="email" type="email" inputmode="email" autocomplete="email" required></div>
      <div class="field"><label for="phone">Celular *</label><input id="phone" inputmode="numeric" maxlength="10" autocomplete="tel" placeholder="09…" required></div>
      <div class="field"><label for="cedula">Cédula (opcional, solo si deseas factura a tu nombre)</label><input id="cedula" inputmode="numeric" maxlength="10" autocomplete="off"></div>
      <div class="field"><label for="password">Contraseña *</label><input id="password" type="password" autocomplete="new-password" minlength="8" required><p class="hint">Mínimo 8 caracteres.</p></div>
      <label class="check"><input type="checkbox" id="privacy"> <span>He leído y acepto la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</span></label>
      <div id="msg"></div>
      <div class="actions"><button class="btn" type="submit" id="create" disabled>Crear cuenta</button></div>
    </form>
    <p style="text-align:center">¿Ya tienes cuenta? <a href="#/login">Inicia sesión</a></p>`;
  const form = el.querySelector('#reg-form');
  const button = el.querySelector('#create');
  const privacy = el.querySelector('#privacy');
  const msg = el.querySelector('#msg');
  const field = (id) => el.querySelector('#' + id);
  // HU-02 C5: the button stays disabled until the policy is accepted.
  privacy.addEventListener('change', () => (button.disabled = !privacy.checked));
  // HU-02 C3: the cédula is checked next to the field as soon as it is complete.
  field('cedula').addEventListener('change', () => {
    const errors = validateRegistration({ fullName: 'x', email: 'a@b.ec', phone: '0900000000', cedula: field('cedula').value, password: '12345678', acceptedPrivacy: true });
    setFieldError(field('cedula'), errors.cedula);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.innerHTML = '';
    const data = {
      fullName: field('fullName').value,
      email: field('email').value,
      phone: field('phone').value.trim(),
      cedula: field('cedula').value.trim(),
      password: field('password').value,
      acceptedPrivacy: privacy.checked,
      privacyVersion: state.settings?.privacyVersion || '1.0',
    };
    const errors = validateRegistration(data);
    for (const id of ['fullName', 'email', 'phone', 'cedula', 'password']) setFieldError(field(id), errors[id]);
    if (Object.keys(errors).length) {
      msg.innerHTML = errorBox(Object.values(errors)[0]);
      return;
    }
    button.disabled = true;
    button.textContent = 'Creando cuenta…';
    try {
      await api.register(data);
      ctx.toast('¡Bienvenida! Tu cuenta está lista');
      await ctx.onLogin();
    } catch (error) {
      if (error.field === 'email') setFieldError(field('email'), error.message);
      msg.innerHTML = error.code === 'confirm' ? `<div class="alert info">${esc(error.message)}</div>` : errorBox(await ctx.handleError(error));
      button.disabled = !privacy.checked;
      button.textContent = 'Crear cuenta';
    }
  });
}
