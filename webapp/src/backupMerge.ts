import type { Word } from './scheduler';

// Restoring a backup ADDS its words to the ones already on this device; nothing is removed.
//  • A word that isn't here yet is added at the end of the list.
//  • A word that is here in both (same id, or an own word with the same German word and article)
//    keeps whichever copy has more learning progress, and the lists it is on are combined.
//  • Recordings are only added, never deleted.

/** More reviews wins; with equal reviews the one reviewed most recently. */
function progress(w: Word): [number, number] {
  return [w.reviewCount ?? 0, w.lastReviewed ?? w.introducedAt ?? -1];
}
function moreProgress(a: Word, b: Word): boolean {
  const [ra, ta] = progress(a);
  const [rb, tb] = progress(b);
  return ra !== rb ? ra > rb : ta > tb;
}

const sameText = (a: Word, b: Word) =>
  a.article === b.article && a.german.trim().toLocaleLowerCase('de') === b.german.trim().toLocaleLowerCase('de');

export interface MergeResult {
  words: Word[];
  deletedIds: string[];
  added: number;
  updated: number;
  /** Recording file names the merged words use that came from the backup. */
  recordingsFromBackup: string[];
}

export function mergeWords(local: Word[], localDeletedIds: string[], incoming: Word[]): MergeResult {
  const words = [...local];
  let order = Math.max(0, ...local.map((w) => w.order));
  let added = 0;
  let updated = 0;
  const fromBackup: Word[] = [];

  for (const inc of incoming) {
    const i = words.findIndex((w) => w.id === inc.id || (!!(w.custom || inc.custom) && sameText(w, inc)));
    if (i === -1) {
      const w = { ...inc, order: ++order };
      words.push(w);
      fromBackup.push(w);
      added++;
      continue;
    }
    const mine = words[i];
    const winner = moreProgress(inc, mine) ? inc : mine;
    const merged: Word = {
      ...winner,
      id: mine.id,
      order: mine.order,
      // Keep the word on every list it is on in either copy.
      starred: !!(mine.starred || inc.starred) || undefined,
      queued: !!(mine.queued || inc.queued),
      listen: mine.listen === undefined && inc.listen === undefined ? undefined : !!(mine.listen || inc.listen),
      // Keep a recording if only one copy has one.
      exampleAudio: winner.exampleAudio ?? mine.exampleAudio ?? inc.exampleAudio,
      wordAudio: winner.wordAudio ?? mine.wordAudio ?? inc.wordAudio,
    };
    if (JSON.stringify(merged) !== JSON.stringify(mine)) {
      words[i] = merged;
      updated++;
      if (merged.exampleAudio !== mine.exampleAudio || merged.wordAudio !== mine.wordAudio) fromBackup.push(merged);
    }
  }

  // A built-in word that comes back from the backup is no longer "deleted" here.
  const present = new Set(words.map((w) => w.id));
  const recordingsFromBackup = new Set<string>();
  const incomingAudio = new Set(incoming.flatMap((w) => [w.exampleAudio, w.wordAudio]).filter(Boolean) as string[]);
  fromBackup.forEach((w) =>
    [w.exampleAudio, w.wordAudio].forEach((n) => n && incomingAudio.has(n) && recordingsFromBackup.add(n)),
  );

  return {
    words,
    deletedIds: localDeletedIds.filter((id) => !present.has(id)),
    added,
    updated,
    recordingsFromBackup: [...recordingsFromBackup],
  };
}
