// Maps each library name to its stand-in (used by build.mjs).
export const ALIASES = {
  '@react-native-async-storage/async-storage': 'export { AsyncStorage as default } from "./shims/others.js";',
  '@react-native-community/netinfo': 'export { NetInfo as default } from "./shims/others.js";',
  'react-native-safe-area-context': 'export { SafeAreaProvider, useSafeAreaInsets } from "./shims/others.js";',
  '@expo/vector-icons': 'export { Ionicons } from "./shims/others.js";',
  'expo-status-bar': 'export { StatusBar } from "./shims/others.js";',
  'expo-image-picker': 'import { ImagePicker } from "./shims/others.js"; export const { requestMediaLibraryPermissionsAsync, requestCameraPermissionsAsync, launchImageLibraryAsync, launchCameraAsync } = ImagePicker;',
  '@supabase/supabase-js': 'export { createClient } from "./shims/others.js";',
  'react-native-url-polyfill': 'export const setupURLPolyfill = () => {};',
};
