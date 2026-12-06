// App configuration. Only PUBLIC values go here: the Supabase URL and the anon (publishable) key are
// public by design (security comes from the RLS rules). The Gemini key NEVER goes here: it lives in
// the secrets of the Supabase Edge Function "assistant".
export const CONFIG = {
  // true  = demo mode: fictitious data saved on this phone, no Supabase needed.
  // false = real data in Supabase (fill in the two values below first).
  DEMO: true,
  SUPABASE_URL: '', // e.g. 'https://abcdefghijkl.supabase.co'
  SUPABASE_ANON_KEY: '', // Supabase → Project Settings → API Keys → anon / publishable key
  // Public address of the privacy policy (web/privacidad.html published on Cloudflare).
  // Leave it empty until it is published: the app always shows the full text inside.
  PRIVACY_URL: '',
  APP_VERSION: '2.0.0',
};
