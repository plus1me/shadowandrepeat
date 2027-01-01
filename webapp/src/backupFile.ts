import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Phone: the backup is written to a temporary file and handed to the share sheet,
// so it can be saved to Files / Google Drive, AirDropped, or sent by email or message.

export async function saveBackupFile(filename: string, text: string): Promise<void> {
  const f = new File(Paths.cache, filename);
  if (f.exists) f.delete();
  f.create();
  await f.write(text);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save backup' });
}

/** Lets the user pick a backup file. Resolves null if they cancel. */
export async function pickBackupFile(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.length) return null;
  return new File(r.assets[0].uri).text();
}
