// P12 · Asistente IA (HU-14). Pre-computed context → Gemini through the Edge Function; if the AI fails
// or takes more than 15 s, the answer is calculated by rules and labeled as such.
import { esc } from '../core/format.js';
import { answerByRules, buildContext, MAX_QUESTION_CHARS, SUGGESTED_QUESTIONS } from '../core/insights.js';
import { periodStart } from '../core/sales.js';

const CHAT_KEY = 'marielisa-assistant-chat';

function loadChat() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAT_KEY) || '[]');
  } catch {
    return [];
  }
}
function saveChat(messages) {
  try {
    sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-30)));
  } catch {
    /* ignore */
  }
}

function bubble(m) {
  if (m.role === 'me') return `<div class="bubble me">${esc(m.text)}</div>`;
  if (m.role === 'system') return `<div class="bubble system" role="status">${esc(m.text)}</div>`;
  const tag = m.ai
    ? '<span class="tag"><span class="badge ai">Generado por IA</span></span>'
    : `<span class="tag"><span class="badge rules">${esc(m.note || 'Respuesta calculada sin IA')}</span></span>`;
  return `<div class="bubble bot">${esc(m.text)}${tag}</div>`;
}

export async function render(ctx) {
  const { el, api, state } = ctx;
  const limit = state.settings.aiDailyLimit;
  const messages = loadChat();
  let used = 0;
  try {
    used = await api.getAiUsageToday();
  } catch {
    /* the counter is informative */
  }
  let busy = false;

  el.innerHTML = `
    <div class="row" style="margin-bottom:8px">
      <p class="muted small" style="margin:0">Pregunta por stock y ventas. No tengo datos de clientas.</p>
      <span class="badge" id="counter" title="Consultas de hoy">${used}/${limit} hoy</span>
    </div>
    ${api.mode === 'demo' ? '<div class="alert warn small">Modo demostración: sin conexión a Gemini, las respuestas se calculan por reglas con los mismos datos.</div>' : ''}
    <div class="chips" id="suggestions">${SUGGESTED_QUESTIONS.map((q) => `<button type="button" class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="chat" id="chat" aria-live="polite"></div>
    <form class="chat-input" id="ask-form">
      <label for="question" class="visually-hidden">Escribe tu pregunta</label>
      <input id="question" maxlength="${MAX_QUESTION_CHARS}" placeholder="Escribe tu pregunta…" autocomplete="off">
      <button class="btn" type="submit" aria-label="Enviar">➤</button>
    </form>`;

  const chat = el.querySelector('#chat');
  const counter = el.querySelector('#counter');
  const draw = (pending = false) => {
    chat.innerHTML = messages.map(bubble).join('') + (pending ? '<div class="bubble bot muted" aria-busy="true">Pensando…</div>' : '');
    chat.lastElementChild?.scrollIntoView({ block: 'nearest' });
  };
  draw();

  async function ask(question) {
    const q = question.trim().slice(0, MAX_QUESTION_CHARS);
    if (!q || busy) return;
    busy = true;
    messages.push({ role: 'me', text: q });
    draw(true);

    let context;
    try {
      const [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart('last30') })]);
      context = buildContext({ products, sales, threshold: state.settings.lowStockThreshold });
    } catch (error) {
      messages.push({ role: 'system', text: await ctx.handleError(error) });
      finish();
      return;
    }

    if (used >= limit) {
      messages.push({ role: 'system', text: 'Llegaste al límite de consultas de hoy' }); // HU-14 C6
      finish();
      return;
    }
    try {
      const answer = await api.askAssistant(q, context);
      messages.push({ role: 'bot', text: answer.text, ai: true });
      used += 1;
    } catch (error) {
      if (error.code === 'ai_limit') {
        messages.push({ role: 'system', text: 'Llegaste al límite de consultas de hoy' });
        used = limit;
      } else if (error.code === 'forbidden' || error.code === 'auth') {
        messages.push({ role: 'system', text: await ctx.handleError(error) });
      } else {
        // HU-14 C4: AI unavailable, timeout or offline → rules with the same context.
        const note =
          error.code === 'offline'
            ? 'Sin conexión: respuesta calculada sin IA'
            : error.demo
              ? 'Modo demostración: respuesta calculada sin IA'
              : 'El asistente no está disponible; respuesta calculada sin IA';
        if (error.code !== 'offline') used += 1;
        messages.push({ role: 'bot', text: answerByRules(q, context).text, ai: false, note });
      }
    }
    finish();
  }

  function finish() {
    busy = false;
    saveChat(messages);
    if (!ctx.isCurrent()) return;
    counter.textContent = `${Math.min(used, limit)}/${limit} hoy`;
    draw();
  }

  el.querySelector('#ask-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = el.querySelector('#question');
    const q = input.value;
    input.value = '';
    ask(q);
  });
  el.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.q)));
  if (!messages.length) chat.innerHTML = '<div class="empty small">Toca una pregunta sugerida o escribe la tuya.</div>';
}
