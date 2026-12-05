// Single data interface for the views. It picks the demo implementation (local.js) or the
// Supabase one (cloud.js) according to js/config.js. Views never call Supabase directly.
import { CONFIG } from '../config.js';
import { createLocalApi } from './local.js';

export async function createApi() {
  if (CONFIG.DEMO) return createLocalApi();
  const { createCloudApi } = await import('./cloud.js');
  return createCloudApi(CONFIG);
}
