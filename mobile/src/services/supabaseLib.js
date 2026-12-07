// supabase-js for React Native. Expo SDK 54 already includes a standard URL implementation, so no
// URL polyfill is loaded (react-native-url-polyfill made createClient fail in Expo Go from Snack).
import { createClient } from '@supabase/supabase-js';

export const supabaseLibrary = { createClient };
