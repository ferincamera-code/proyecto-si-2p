// Stand-ins for the Expo libraries used by the app (only for the browser walkthrough).
import { createElement } from 'react';

// @react-native-async-storage/async-storage
export const AsyncStorage = {
  getAllKeys: async () => Object.keys(localStorage),
  multiGet: async (keys) => keys.map((k) => [k, localStorage.getItem(k)]),
  getItem: async (k) => localStorage.getItem(k),
  setItem: async (k, v) => localStorage.setItem(k, v),
  removeItem: async (k) => localStorage.removeItem(k),
};

// @react-native-community/netinfo
const netListeners = new Set();
export const NetInfo = {
  addEventListener: (fn) => {
    netListeners.add(fn);
    return () => netListeners.delete(fn);
  },
};
window.__setOnline = (online) => netListeners.forEach((fn) => fn({ isConnected: online }));

// react-native-safe-area-context
export const SafeAreaProvider = ({ children }) => children;
export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 });

// @expo/vector-icons
const GLYPHS = {
  'home-outline': '⌂', 'cash-outline': '$', 'grid-outline': '▦', 'sparkles-outline': '✦', 'menu-outline': '☰',
  'shirt-outline': '✿', 'bag-outline': '◫', 'receipt-outline': '≡', 'person-outline': '☺', 'log-in-outline': '→', 'arrow-back': '←',
};
export const Ionicons = ({ name, size = 22, color }) =>
  createElement('span', { 'aria-hidden': 'true', 'data-icon': name, style: { fontSize: size - 2, lineHeight: `${size}px`, height: size, display: 'block', textAlign: 'center', color } }, GLYPHS[name] || '•');

// expo-status-bar
export const StatusBar = () => null;

// expo-image-picker: the test puts the next photo in window.__nextPick (or null to cancel).
window.__nextPick = null;
const pick = async () => (window.__nextPick ? { canceled: false, assets: [window.__nextPick] } : { canceled: true, assets: [] });
export const ImagePicker = {
  requestMediaLibraryPermissionsAsync: async () => ({ granted: true }),
  requestCameraPermissionsAsync: async () => ({ granted: true }),
  launchImageLibraryAsync: pick,
  launchCameraAsync: pick,
};

// @supabase/supabase-js (not used in demo mode)
export function createClient() {
  throw new Error('Supabase is not available in the browser walkthrough');
}
