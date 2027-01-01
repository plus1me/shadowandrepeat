import { seedWords } from '../src/seed';
import * as S from '../src/scheduler';
import * as R from '../src/routine';
import { mergeWords } from '../src/backupMerge';
let n = 0;
const ok = (c: boolean, m: string) => { if (!c) { console.error('FAIL', m); process.exit(1); } n++; };
const w0 = seedWords().find(w => w.german === 'Schmetterling')!;
let w = S.introduce(w0, 0);
ok(w.dueDate === 20 * S.MINUTE, 'first review in 20 min');
ok(Math.abs(S.recall(w, w.dueDate!) - 0.8) < 1e-9, 'recall 80% when due');
w = S.applyGrade('good', w, w.dueDate!); ok(w.stage === 1, 'good -> next stage');
w = S.applyGrade('easy', w, w.dueDate!); ok(w.stage === 3, 'easy skips a stage');
w = S.applyGrade('again', w, w.dueDate!); ok(w.stage === 0 && w.lapses === 1, 'again resets');
const p = S.applyPractice('good', S.introduce(w0, 0), 5);
ok(p.stage === 0 && p.practiceCount === 1, 'practice keeps schedule');
const adj = seedWords().find(x => x.german === 'schnell')!;
ok(S.fullForm(adj) === 'schnell' && S.articlePrefix(adj) === '', 'no-article words');
ok(new Set(seedWords().map(x => x.id)).size === seedWords().length, 'unique ids');
ok(S.isInListen({ ...w0, exampleAudio: 'a.m4a' }) && !S.isInListen({ ...w0, exampleAudio: 'a.m4a', listen: false }), 'listen membership');
ok(R.SESSIONS.map(s => s.reps).join() === '3,6,9', '3-6-9');
const starred = seedWords().map((x, i) => (i === 3 ? { ...x, starred: true } : x));
ok(R.routineWords(starred).length === 1, 'routine uses remember list');
// Adding a backup: new words are added, nothing is removed, more progress wins, lists are combined.
{
  const seed = seedWords();
  const here = seed.map((x, i) => (i === 0 ? { ...x, starred: true } : x));
  const learned = S.applyGrade('good', S.introduce(seed[1], 0), 20 * S.MINUTE);
  const mine = { ...seed[0], id: 'custom-1', custom: true, german: 'Fahrrad', article: 'das' as const, exampleAudio: 'custom-1-example.m4a' };
  const dupe = { ...mine, id: 'custom-2' }; // same own word added on another phone
  const backup = [{ ...seed[0], starred: false, listen: true }, learned, mine, dupe];
  const m = mergeWords(here, ['x-deleted'], backup);
  ok(m.words.length === here.length + 1, 'merge adds only the new own word (no duplicate)');
  ok(m.added === 1 && m.words.some((x) => x.id === 'custom-1'), 'merge counts added words');
  ok(m.words.find((x) => x.id === seed[0].id)!.starred === true && m.words.find((x) => x.id === seed[0].id)!.listen === true, 'merge combines lists');
  ok(m.words.find((x) => x.id === seed[1].id)!.reviewCount === learned.reviewCount, 'merge keeps the copy with more progress');
  ok(m.recordingsFromBackup.join() === 'custom-1-example.m4a', 'merge brings the new word\'s recording');
  const again = mergeWords(m.words, m.deletedIds, backup);
  ok(again.added === 0 && again.updated === 0 && again.words.length === m.words.length, 'adding the same backup twice changes nothing');
  const progressed = S.applyGrade('good', learned, learned.dueDate!);
  ok(mergeWords([...seed.slice(0, 1), progressed, ...seed.slice(2)], [], backup).words.find((x) => x.id === seed[1].id)!.reviewCount === progressed.reviewCount, 'merge keeps local progress when it is ahead');
}
console.log(`${n} checks passed`);
