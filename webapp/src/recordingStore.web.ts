// Web: recordings are kept in the browser's own database (IndexedDB), in this browser only.
// They are loaded into memory at start-up so playback can start instantly.

const DB_NAME = 'vergissmeinnicht';
const STORE = 'recordings';
const urls = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const req = run(db.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

/** Loads every saved recording so it can play straight away. Never throws. */
export async function initRecordings(): Promise<void> {
  try {
    const keys = (await tx('readonly', (s) => s.getAllKeys())) as string[];
    const blobs = (await tx('readonly', (s) => s.getAll())) as Blob[];
    keys.forEach((k, i) => urls.set(k, URL.createObjectURL(blobs[i])));
  } catch {
    // Private browsing or storage blocked: recordings just won't persist.
  }
}

export function recordingUri(name: string): string {
  return urls.get(name) ?? '';
}

export function recordingExists(name?: string): boolean {
  return !!name && urls.has(name);
}

/** Saves a fresh recording (a blob: URL from the browser recorder). */
export async function keepRecording(tempUri: string, name: string): Promise<string> {
  const blob = await (await fetch(tempUri)).blob();
  urls.set(name, URL.createObjectURL(blob));
  try {
    await tx('readwrite', (s) => s.put(blob, name));
  } catch {
    // Kept for this visit only.
  }
  return name;
}

export function deleteRecording(name?: string) {
  if (!name) return;
  const url = urls.get(name);
  if (url) URL.revokeObjectURL(url);
  urls.delete(name);
  tx('readwrite', (s) => s.delete(name)).catch(() => {});
}

// ---- Backup: read and write recordings as base64 text ----

export function listRecordings(): string[] {
  return [...urls.keys()];
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function readRecording(name: string): Promise<{ data: string; type: string } | null> {
  const url = urls.get(name);
  if (!url) return null;
  try {
    const blob = await (await fetch(url)).blob();
    return { data: await blobToBase64(blob), type: blob.type || 'audio/webm' };
  } catch {
    return null;
  }
}

export async function writeRecording(name: string, data: string, type = 'audio/webm'): Promise<void> {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type });
  const old = urls.get(name);
  if (old) URL.revokeObjectURL(old);
  urls.set(name, URL.createObjectURL(blob));
  await tx('readwrite', (s) => s.put(blob, name));
}
