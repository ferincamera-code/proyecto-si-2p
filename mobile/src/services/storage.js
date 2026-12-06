// Key-value storage on the phone. AsyncStorage is asynchronous, but the demo service (local.js) and
// the cart read synchronously, like localStorage in the web version. So everything is loaded into
// memory once when the app starts (hydrateStorage) and every change is written to the phone in the
// background, in order.
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'marielisa-';
const cache = new Map();
let queue = Promise.resolve();

function persist(task) {
  queue = queue.then(task).catch(() => {
    /* a failed write keeps the value in memory; the next change writes again */
  });
  return queue;
}

export async function hydrateStorage() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    const pairs = keys.length ? await AsyncStorage.multiGet(keys) : [];
    for (const [key, value] of pairs) if (value != null) cache.set(key, value);
  } catch {
    /* storage unavailable: the app works in memory */
  }
}

/** Same methods as localStorage (synchronous), backed by AsyncStorage. */
export const storage = {
  getItem: (key) => (cache.has(key) ? cache.get(key) : null),
  setItem: (key, value) => {
    const text = String(value);
    cache.set(key, text);
    persist(() => AsyncStorage.setItem(key, text));
  },
  removeItem: (key) => {
    cache.delete(key);
    persist(() => AsyncStorage.removeItem(key));
  },
};

/** Waits until every pending write reached the phone (used before reloading demo data). */
export function flushStorage() {
  return queue;
}

/** Values that last only while the app is open (like sessionStorage in the web version). */
const session = new Map();
export const sessionStore = {
  get: (key, fallback = null) => (session.has(key) ? session.get(key) : fallback),
  set: (key, value) => session.set(key, value),
  remove: (key) => session.delete(key),
  clear: () => session.clear(),
};
