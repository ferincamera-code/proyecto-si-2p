// P13 · Más: profile, privacy policy, password, settings (admin) and logout (HU-01, HU-15).
import { CONFIG } from '../config.js';
import { ROLE_LABELS } from '../core/catalog.js';
import { esc } from '../core/format.js';
import { can } from '../core/roles.js';
import { errorBox } from './ui.js';

export async function render(ctx) {
  const { el, api, state } = ctx;
  const user = state.user;
  const demo = api.mode === 'demo';
  el.innerHTML = `
    <div class="card">
      <strong>${esc(user.fullName)}</strong> · <span class="muted">${esc(user.email)}</span><br>
      <span class="badge" style="margin-top:6px">${esc(ROLE_LABELS[user.role])}</span>
    </div>
    <ul class="list">
      <li><a class="row" href="#/politica"><span>Política de privacidad</span><span class="chevron">›</span></a></li>
      <li><a class="row" href="#/cambiar-contrasena"><span>Cambiar contraseña</span><span class="chevron">›</span></a></li>
      <li class="row"><span>Acerca de la app</span><span class="muted">v${esc(CONFIG.APP_VERSION)} · ${demo ? 'demostración' : 'conectada'}</span></li>
    </ul>
    ${
      can(user, 'settings.edit')
        ? `<p class="section-title">Ajustes (administradora)</p>
          <form class="card" id="settings-form" novalidate>
            <div class="field"><label for="threshold">Límite de stock bajo (unidades)</label>
              <input id="threshold" inputmode="numeric" value="${state.settings.lowStockThreshold}"></div>
            <div class="field"><label for="shippingFee">Tarifa de envío (USD)</label>
              <input id="shippingFee" inputmode="decimal" value="${esc(String(state.settings.shippingFee).replace('.', ','))}"></div>
            <p class="label">Datos para la transferencia (los ve la clienta al pedir)</p>
            <div class="field"><label for="bankName">Banco</label><input id="bankName" maxlength="80" value="${esc(state.settings.bankName)}"></div>
            <div class="field"><label for="bankAccountType">Tipo de cuenta</label><input id="bankAccountType" maxlength="80" value="${esc(state.settings.bankAccountType)}"></div>
            <div class="field"><label for="bankAccountNumber">Número de cuenta</label><input id="bankAccountNumber" inputmode="numeric" maxlength="80" value="${esc(state.settings.bankAccountNumber)}"></div>
            <div class="field"><label for="bankAccountHolder">Titular</label><input id="bankAccountHolder" maxlength="80" value="${esc(state.settings.bankAccountHolder)}"></div>
            <div id="settings-msg"></div>
            <button class="btn" type="submit">Guardar ajustes</button>
          </form>`
        : ''
    }
    ${
      demo
        ? `<p class="section-title">Modo demostración</p>
          <div class="card"><p class="muted" style="margin-top:0">Vuelve a los datos ficticios iniciales en este navegador.</p>
          <button class="btn secondary" type="button" id="reset">Restablecer datos de demostración</button></div>`
        : ''
    }
    <div class="actions"><button class="btn secondary" type="button" id="logout">Cerrar sesión</button></div>`;

  el.querySelector('#logout').addEventListener('click', ctx.logout);
  el.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = el.querySelector('#settings-msg');
    try {
      const value = (id) => el.querySelector('#' + id).value;
      state.settings = await api.updateSettings({
        lowStockThreshold: value('threshold'),
        shippingFee: value('shippingFee'),
        bankName: value('bankName'),
        bankAccountType: value('bankAccountType'),
        bankAccountNumber: value('bankAccountNumber'),
        bankAccountHolder: value('bankAccountHolder'),
      });
      box.innerHTML = '<div class="alert ok">Ajustes guardados.</div>';
    } catch (error) {
      box.innerHTML = errorBox(await ctx.handleError(error));
    }
  });
  const reset = el.querySelector('#reset');
  reset?.addEventListener('click', async () => {
    if (reset.dataset.confirm !== '1') {
      reset.dataset.confirm = '1';
      reset.textContent = 'Toca otra vez para confirmar';
      return;
    }
    await api.resetDemo();
    try {
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
    await ctx.logout();
    ctx.toast('Datos de demostración restablecidos');
  });
}
