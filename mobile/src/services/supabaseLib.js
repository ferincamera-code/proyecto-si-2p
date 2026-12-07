// supabase-js for React Native: URL polyfill + the session saved with AsyncStorage.
import { setupURLPolyfill } from 'react-native-url-polyfill';
import { createClient } from '@supabase/supabase-js';

setupURLPolyfill();

export const supabaseLibrary = { createClient };
