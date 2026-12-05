// App configuration. Only PUBLIC values go here: the Supabase URL and the anon key are public by
// design (security comes from the RLS rules). The Gemini key NEVER goes here: it lives in the
// Supabase Edge Function secrets.
export const CONFIG = {
  // true  = demo mode: fictitious data saved in this browser, no Supabase needed.
  // false = real data in Supabase (fill in the two values below first).
  DEMO: true,
  SUPABASE_URL: '', // e.g. 'https://abcdefghijkl.supabase.co'
  SUPABASE_ANON_KEY: '', // Supabase → Project Settings → API Keys → anon / publishable key
  APP_VERSION: '1.1.0',
};
