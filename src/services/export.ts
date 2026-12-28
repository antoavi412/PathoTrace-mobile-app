import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

export async function writeCacheFile(fileName: string, content: string): Promise<string | null> {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return null;
  const uri = `${dir}${fileName}`;
  await FileSystem.writeAsStringAsync(uri, content);
  return uri;
}

export async function shareTextFile(
  fileName: string,
  content: string,
  mimeType: string,
  dialogTitle: string
): Promise<void> {
  const uri = await writeCacheFile(fileName, content);
  if (uri && (await Sharing.isAvailableAsync())) {
    await Sharing.shareAsync(uri, {
      mimeType,
      dialogTitle,
      UTI:
        mimeType === 'text/csv'
          ? 'public.comma-separated-values-text'
          : mimeType === 'application/json'
            ? 'public.json'
            : undefined,
    });
    return;
  }
  await Share.share({ title: fileName, message: content });
}

export async function shareHtmlAsPdf(
  html: string,
  fileName: string,
  dialogTitle: string
): Promise<void> {
  if (Platform.OS === 'web') {
    await Share.share({ title: fileName, message: dialogTitle });
    return;
  }
  const result = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle,
    });
    return;
  }
  throw new Error('Sharing is not available on this device.');
}

export async function readFileAsText(uri: string): Promise<string> {
  return FileSystem.readAsStringAsync(uri);
}

export async function copyToClipboard(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

export async function readClipboard(): Promise<string> {
  return Clipboard.getStringAsync();
}
