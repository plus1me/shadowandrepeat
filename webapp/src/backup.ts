import { listRecordings, readRecording, writeRecording, deleteRecording } from './audio';
import type { Word } from './scheduler';

// One backup file holds everything: words, lists, progress, routine settings and recordings.
// The same file works on iPhone, Android and the website.

export const BACKUP_APP = 'shadowandrepeat';
export const BACKUP_VERSION = 1;

export interface BackupData {
  words: Word[];
  clockOffset: number;
  routine: unknown;
  deletedIds: string[];
}

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: BackupData;
  /** Recording file name -> audio as base64. */
  recordings: Record<string, { type: string; data: string }>;
}

/** Recording names the words actually use. */
function usedRecordings(words: Word[]): string[] {
  const names = new Set<string>();
  words.forEach((w) => {
    if (w.exampleAudio) names.add(w.exampleAudio);
    if (w.wordAudio) names.add(w.wordAudio);
  });
  return [...names];
}

export async function buildBackup(data: BackupData): Promise<{ text: string; words: number; recordings: number }> {
  const recordings: BackupFile['recordings'] = {};
  const available = new Set(listRecordings());
  for (const name of usedRecordings(data.words)) {
    if (!available.has(name)) continue;
    const r = await readRecording(name);
    if (r) recordings[name] = r;
  }
  const file: BackupFile = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
    recordings,
  };
  return { text: JSON.stringify(file), words: data.words.length, recordings: Object.keys(recordings).length };
}

/** Checks a backup file and returns its contents. Throws an Error with a readable message. */
export function parseBackup(text: string): BackupFile {
  let b: Partial<BackupFile>;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Shadow & Repeat backup.");
  }
  if (b?.app !== BACKUP_APP || !b.data || !Array.isArray(b.data.words)) {
    throw new Error("This file isn't a Shadow & Repeat backup.");
  }
  if ((b.version ?? 0) > BACKUP_VERSION) {
    throw new Error('This backup was made with a newer version of the app. Please update the app first.');
  }
  return {
    app: BACKUP_APP,
    version: b.version ?? 1,
    exportedAt: b.exportedAt ?? '',
    data: {
      words: b.data.words,
      clockOffset: b.data.clockOffset ?? 0,
      routine: b.data.routine,
      deletedIds: b.data.deletedIds ?? [],
    },
    recordings: b.recordings ?? {},
  };
}

/** Replaces this device's recordings with the ones in the backup. */
export async function restoreRecordings(b: BackupFile): Promise<number> {
  const keep = new Set(Object.keys(b.recordings));
  listRecordings()
    .filter((n) => !keep.has(n))
    .forEach((n) => deleteRecording(n));
  let count = 0;
  for (const [name, r] of Object.entries(b.recordings)) {
    try {
      await writeRecording(name, r.data, r.type);
      count++;
    } catch {
      // Skip a broken recording; the word still works with the built-in voice.
    }
  }
  return count;
}
