import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

const PHOTO_DIR_NAME = 'pathotrace-photos';

async function persistPhoto(uri: string): Promise<string> {
  const baseDir = FileSystem.documentDirectory;
  if (!baseDir) return uri;
  const targetDir = `${baseDir}${PHOTO_DIR_NAME}`;
  try {
    await FileSystem.makeDirectoryAsync(targetDir, { intermediates: true });
  } catch {
    // Directory already exists.
  }
  const match = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(uri);
  const ext = (match?.[1] ?? 'jpg').slice(0, 5).toLowerCase();
  const target = `${targetDir}/photo-${Date.now()}-${Math.floor(Math.random() * 1000)}.${ext}`;
  await FileSystem.copyAsync({ from: uri, to: target });
  return target;
}

export async function pickFarmPhoto(source: PhotoSource): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Camera permission is needed to take a photo.');
    }
  } else {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Photo library permission is needed to choose a photo.');
    }
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.7,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.7,
        });

  if (result.canceled || !result.assets?.[0]?.uri) return null;
  return persistPhoto(result.assets[0].uri);
}

export async function deleteStoredPhoto(uri?: string): Promise<void> {
  if (!uri) return;
  const baseDir = FileSystem.documentDirectory;
  if (!baseDir || !uri.startsWith(`${baseDir}${PHOTO_DIR_NAME}`)) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Ignore cleanup failures.
  }
}
