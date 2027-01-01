import { Directory, File, Paths } from 'expo-file-system';

// Phone: the user's own recordings live in <documents>/recordings. Words store only the
// file name, because the documents path can change between app updates on iOS.

function recordingsDir(): Directory {
  const dir = new Directory(Paths.document, 'recordings');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Nothing to load up front on the phone: files are read when played. */
export async function initRecordings(): Promise<void> {}

export function recordingUri(name: string): string {
  return new File(recordingsDir(), name).uri;
}

export function recordingExists(name?: string): boolean {
  if (!name) return false;
  try {
    return new File(recordingsDir(), name).exists;
  } catch {
    return false;
  }
}

/** Copies a fresh recording out of the temp/cache folder into permanent storage. */
export async function keepRecording(tempUri: string, name: string): Promise<string> {
  const target = new File(recordingsDir(), name);
  await new File(tempUri).copy(target, { overwrite: true });
  return name;
}

export function deleteRecording(name?: string) {
  if (!name) return;
  try {
    const f = new File(recordingsDir(), name);
    if (f.exists) f.delete();
  } catch {
    // Already gone: nothing to do.
  }
}
