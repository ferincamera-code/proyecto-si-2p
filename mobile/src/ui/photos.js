// Photos included in the app (demo mode). The demo data stores "asset:<name>"; Supabase stores a
// public https address; a photo taken on the phone in demo mode is a file address (file://...).
// React Native needs one `require` per image, so each photo is listed here.
import { CONFIG } from '../config.js';

const BUNDLED = {
  'b01-royal-top': require('../../assets/productos/b01-royal-top.jpg'),
  'b02-blusa-opera': require('../../assets/productos/b02-blusa-opera.jpg'),
  'c01-martini-set': require('../../assets/productos/c01-martini-set.jpg'),
  'p01-royal-pant': require('../../assets/productos/p01-royal-pant.jpg'),
  'v01-doll-dress': require('../../assets/productos/v01-doll-dress.jpg'),
  'v02-bellini-dress': require('../../assets/productos/v02-bellini-dress.jpg'),
  'v03-magnolia': require('../../assets/productos/v03-magnolia.jpg'),
  'v04-santa-dress': require('../../assets/productos/v04-santa-dress.jpg'),
  'v05-amelie-dress': require('../../assets/productos/v05-amelie-dress.jpg'),
  'v06-miel-dress': require('../../assets/productos/v06-miel-dress.jpg'),
  'v07-gardenia-dress': require('../../assets/productos/v07-gardenia-dress.jpg'),
  'v08-dolce-dress': require('../../assets/productos/v08-dolce-dress.jpg'),
  'v09-eve-dress': require('../../assets/productos/v09-eve-dress.jpg'),
  'v10-date-night-dress': require('../../assets/productos/v10-date-night-dress.jpg'),
  'v11-miss-holiday-dress': require('../../assets/productos/v11-miss-holiday-dress.jpg'),
  'v12-amaretto': require('../../assets/productos/v12-amaretto.jpg'),
  'comprobante-ejemplo': require('../../assets/comprobante-ejemplo.png'),
};

/** Image source for <Image>, or null when there is no photo. */
export function photoSource(url) {
  if (!url) return null;
  if (url.startsWith('asset:')) return BUNDLED[url.slice(6)] || null;
  return { uri: url };
}

/**
 * Second try for a bundled photo that did not load (it happened in Expo Go opened from Snack): the same
 * file in the public GitHub repository (mobile/assets/). Null if PHOTOS_URL is empty.
 */
export function photoFallback(url) {
  if (!url || !url.startsWith('asset:') || !CONFIG.PHOTOS_URL) return null;
  const name = url.slice(6);
  const file = name === 'comprobante-ejemplo' ? 'comprobante-ejemplo.png' : `productos/${name}.jpg`;
  return { uri: `${CONFIG.PHOTOS_URL.replace(/\/$/, '')}/${file}` };
}
