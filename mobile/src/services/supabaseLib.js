// supabase-js for React Native: URL polyfill + the session saved with AsyncStorage.
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

export const supabaseLibrary = { createClient };
