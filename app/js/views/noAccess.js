// HU-01 C2: a customer account cannot open staff screens (in phase 1 there is no catalog yet).
import { esc } from '../core/format.js';

export async function render(ctx) {
  const name = ctx.state.user?.fullName;
  ctx.el.innerHTML = `
    <div class="card">
      <h2>Hola${name ? ', ' + esc(name) : ''}</h2>
      <p>Esta versión de la app es solo para el personal de Marielisa Taller de Modas. El catálogo y los pedidos para clientas llegarán en una próxima versión.</p>
      <p class="muted">Mientras tanto, puedes comprar por WhatsApp, Instagram o en la tienda.</p>
    </div>
    <p><a href="privacidad.html">Política de privacidad</a></p>
    <button class="btn secondary" type="button" id="out">Cerrar sesión</button>`;
  ctx.el.querySelector('#out').addEventListener('click', ctx.logout);
}
