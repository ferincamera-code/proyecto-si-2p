// Single data interface for the screens. It picks the demo implementation (local.js) or the Supabase
// one (cloud.js) according to src/config.js. Screens never call Supabase directly.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { CONFIG } from '../config.js';
import { createLocalApi } from './local.js';
import { createCloudApi } from './cloud.js';
import { hydrateStorage, storage } from './storage.js';
import { network } from './network.js';
import { supabaseLibrary } from './supabaseLib.js';

export async function createApi() {
  await hydrateStorage();
  if (CONFIG.DEMO) return createLocalApi({ storage, isOnline: network.isOnline });
  return createCloudApi(CONFIG, {
    loadLibrary: async () => supabaseLibrary,
    authStorage: AsyncStorage,
    appState: AppState,
    isOnline: network.isOnline,
  });
}
