// The cart lives on the phone (HU-08 C6): it survives closing the app and does not need an account.
import { newRequestId } from '../core/sales.js';
import { storage } from './storage.js';

const KEY = 'marielisa-cart';
const listeners = new Set();

export function subscribeCart(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const notify = () => listeners.forEach((fn) => fn());

export function loadCart() {
  try {
    const cart = JSON.parse(storage.getItem(KEY) || 'null');
    if (cart && Array.isArray(cart.lines)) {
      return { requestId: cart.requestId || newRequestId(), lines: cart.lines, delivery: cart.delivery || '', address: cart.address || '' };
    }
  } catch {
    /* corrupted: start empty */
  }
  return { requestId: newRequestId(), lines: [], delivery: '', address: '' };
}

/** Saves the cart. A change in its lines is a new order attempt (new request id). */
export function saveCart(cart, { linesChanged = true } = {}) {
  const next = { ...cart, requestId: linesChanged ? newRequestId() : cart.requestId };
  storage.setItem(KEY, JSON.stringify(next));
  notify();
  return next;
}

export function clearCart() {
  storage.removeItem(KEY);
  notify();
}
