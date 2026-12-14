// H2 of the closed test: after 5 wrong passwords in a row, the "Ingresar" button is locked for 60 s.
// The counter lives on the phone (it survives closing the app) and goes back to 0 after a correct login.
// Supabase Auth also limits sign-in attempts on the server; this lock is the visible part in the app.
export const MAX_FAILED_LOGINS = 5;
export const LOGIN_LOCK_MS = 60 * 1000;
export const LOGIN_LOCK_MESSAGE = 'Demasiados intentos. Espera 1 minuto.';
export const LOGIN_GUARD_KEY = 'marielisa-login-guard';

const EMPTY = { failures: 0, lockedUntil: 0 };

export function readGuard(storage) {
  try {
    const g = JSON.parse(storage.getItem(LOGIN_GUARD_KEY) || 'null');
    if (g && Number.isFinite(g.failures) && Number.isFinite(g.lockedUntil)) return g;
  } catch {
    /* damaged value: start again */
  }
  return { ...EMPTY };
}

function write(storage, guard) {
  storage.setItem(LOGIN_GUARD_KEY, JSON.stringify(guard));
  return guard;
}

/** Milliseconds left of the lock (0 = unlocked). */
export function lockRemaining(guard, now = Date.now()) {
  return Math.max(0, guard.lockedUntil - now);
}

/** A wrong password: the 5th one in a row locks the button for 60 s and starts the count again. */
export function registerFailure(storage, now = Date.now()) {
  const g = readGuard(storage);
  if (lockRemaining(g, now) > 0) return g;
  const failures = g.failures + 1;
  if (failures >= MAX_FAILED_LOGINS) return write(storage, { failures: 0, lockedUntil: now + LOGIN_LOCK_MS });
  return write(storage, { failures, lockedUntil: 0 });
}

/** A correct login resets the counter. */
export function registerSuccess(storage) {
  return write(storage, { ...EMPTY });
}
