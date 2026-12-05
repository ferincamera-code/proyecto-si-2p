// The cart lives on the phone (HU-08 C6): it survives closing the app and does not need an account.
import { newRequestId } from '../core/sales.js';

const KEY = 'marielisa-cart';

export function loadCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (cart && Array.isArray(cart.lines)) return { requestId: cart.requestId || newRequestId(), lines: cart.lines, delivery: cart.delivery || '', address: cart.address || '' };
  } catch {
    /* storage blocked or corrupted: start empty */
  }
  return { requestId: newRequestId(), lines: [], delivery: '', address: '' };
}

/** Saves the cart. A change in its lines is a new order attempt (new request id). */
export function saveCart(cart, { linesChanged = true } = {}) {
  const next = { ...cart, requestId: linesChanged ? newRequestId() : cart.requestId };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('cart-changed'));
  return next;
}

export function clearCart() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('cart-changed'));
}
