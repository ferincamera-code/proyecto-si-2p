// App configuration. Only PUBLIC values go here: the Supabase URL and the anon (publishable) key are
// public by design (security comes from the RLS rules). The Gemini key NEVER goes here: it lives in
// the secrets of the Supabase Edge Function "assistant".
export const CONFIG = {
  // true  = demo mode: fictitious data saved on this phone, no Supabase needed.
  // false = real data in Supabase (fill in the two values below first).
  DEMO: false,
  SUPABASE_URL: 'https://vciexxlxermrevotbxnc.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_2zElJox_hiNa68c0vYo8TQ_lwy9dHOk', // publishable key (public; RLS protects the data)
  // Public address of the privacy policy (web/privacidad.html published on Cloudflare).
  // Leave it empty until it is published: the app always shows the full text inside.
  PRIVACY_URL: 'https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html',
  // Public copy of the folder mobile/assets (the repository is public). Used only if a bundled photo
  // does not load on the phone, as happened in Expo Go opened from Snack.
  PHOTOS_URL: 'https://raw.githubusercontent.com/ferincamera-code/proyecto-si-2p/main/mobile/assets',
  APP_VERSION: '2.0.0',
};
