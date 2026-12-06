// Takes or chooses a photo with expo-image-picker (included in Expo Go). Returns
// { uri, base64?, type, name, size } or null if the user cancels. base64 is only needed to upload to
// Supabase; in demo mode the app keeps the file address on the phone.
import * as ImagePicker from 'expo-image-picker';
import { base64Size } from '../services/base64.js';

export async function pickImage({ camera = false, withBase64 = false, quality = 0.6, square = false } = {}) {
  const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    const error = new Error(camera ? 'Permite el uso de la cámara en los ajustes del teléfono' : 'Permite el acceso a tus fotos en los ajustes del teléfono');
    error.code = 'permission';
    throw error;
  }
  const options = { mediaTypes: ['images'], quality, base64: withBase64, allowsEditing: square, aspect: square ? [3, 4] : undefined };
  const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const type = asset.mimeType || 'image/jpeg';
  return {
    uri: asset.uri,
    base64: asset.base64 || null,
    type,
    name: asset.fileName || `foto.${type.split('/')[1] || 'jpg'}`,
    size: asset.base64 ? base64Size(asset.base64) : asset.fileSize || 1,
  };
}
