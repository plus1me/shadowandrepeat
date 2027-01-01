import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyLang, getLang, isLang, Lang } from './i18n';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { configurePlayback, deleteRecording, initRecordings } from './audio';
import { buildBackup, parseBackup, restoreRecordings } from './backup';
import { pickBackupFile, saveBackupFile } from './backupFile';
import { onReminderTapped, scheduleRoutineReminders } from './notifications';
import { dayKey, defaultRoutine, ReminderTime, RoutineState, SessionKey } from './routine';
import { applyGrade, applyPractice, Grade, introduce, isNew, reset, Word } from './scheduler';
import { seedWords } from './seed';

const STORAGE_KEY = 'vergissmeinnicht/v1';
const LANG_KEY = 'shadowandrepeat/lang';

export type Tab = 'today' | 'learn' | 'review' | 'words' | 'progress';

interface Saved {
  words: Word[];
  clockOffset: number;
  routine: RoutineState;
  /** Built-in words the user deleted (so app updates don't bring them back). */
  deletedIds: string[];
}

interface Store {
  ready: boolean;
  words: Word[];
  /** Debug clock: lets you fast-forward time to test the schedule. */
  clockOffset: number;
  now: () => number;
  tab: Tab;
  setTab: (t: Tab) => void;
  learn: (id: string) => void;
  grade: (id: string, g: Grade) => void;
  /** Grade a word practised before it was due (see applyPractice). */
  practice: (id: string, g: Grade) => void;
  /** Pick or un-pick words for learning. */
  setQueued: (ids: string[], queued: boolean) => void;
  /** Take words out of learning: their review progress is cleared and they go back to "not picked". */
  stopLearning: (ids: string[]) => void;
  /** Insert a new word or replace an existing one (content edits). */
  saveWord: (w: Word) => void;
  /** Add words to / remove words from the listen list. */
  setListen: (ids: string[], listen: boolean) => void;
  /** Add words to / remove words from the remember list. */
  setStarred: (ids: string[], starred: boolean) => void;
  /** Delete words (and their recordings). Built-in words can be brought back with restoreDeleted. */
  deleteWords: (ids: string[]) => void;
  /** Number of deleted built-in words that can be restored. */
  deletedCount: number;
  restoreDeleted: () => void;
  /** Put a built-in word's text back to the original (keeps progress and recordings). */
  restoreOriginal: (id: string) => void;
  /** The 3-6-9 routine. */
  routine: RoutineState;
  /** Session open in the routine player, if any. */
  activeSession: SessionKey | null;
  openSession: (k: SessionKey | null) => void;
  completeSession: (k: SessionKey) => void;
  /** Turns reminders on/off. Resolves false if notifications aren't allowed. */
  setRemindersOn: (on: boolean) => Promise<boolean>;
  setReminderTime: (k: SessionKey, t: ReminderTime) => void;
  skipAhead: (ms: number) => void;
  resetClock: () => void;
  resetAll: () => void;
  /** Saves everything (words, lists, progress, routine, recordings) as one backup file. */
  exportBackup: () => Promise<{ words: number; recordings: number }>;
  /** App language (English, Deutsch, Türkçe). */
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Settings screen. */
  settingsOpen: boolean;
  openSettings: (open: boolean) => void;
  /** Lets the user pick a backup file and replaces everything with it. Null if they cancel. */
  importBackup: () => Promise<{ words: number; recordings: number } | null>;
}

const StoreContext = createContext<Store | null>(null);

const SEED = seedWords();
export const originalOf = (id: string) => SEED.find((w) => w.id === id);

/**
 * Saved words are the source of truth (they hold your edits and own words).
 * Built-in words added in an app update are appended.
 */
function merge(saved: Word[] | undefined, deletedIds: string[] = []): Word[] {
  if (!saved?.length) return SEED.filter((w) => !deletedIds.includes(w.id));
  const ids = new Set([...saved.map((w) => w.id), ...deletedIds]);
  const upgraded = saved.map((w) => ({
    ...w,
    // Words saved before the Words tab existed were all available to learn.
    queued: w.queued ?? true,
    reviewDates: w.reviewDates ?? [],
    reviewStabilities: w.reviewStabilities ?? [],
  }));
  const maxOrder = Math.max(0, ...upgraded.map((w) => w.order));
  const added = SEED.filter((w) => !ids.has(w.id)).map((w, i) => ({ ...w, order: maxOrder + 1 + i }));
  return [...upgraded, ...added];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [words, setWords] = useState<Word[]>(SEED);
  const [clockOffset, setClockOffset] = useState(0);
  const [tab, setTab] = useState<Tab>('today');
  const [routine, setRoutine] = useState<RoutineState>(defaultRoutine);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [activeSession, setActiveSession] = useState<SessionKey | null>(null);
  const [lang, setLangState] = useState<Lang>(getLang());
  const [settingsOpen, openSettings] = useState(false);
  // Re-render once a minute so "due" counts stay fresh while the app is open.
  const [, setTick] = useState(0);

  useEffect(() => {
    configurePlayback();
    // Load recordings first (instant on the phone; reads the browser database on the web).
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        if (isLang(saved)) {
          applyLang(saved);
          setLangState(saved);
        }
      })
      .catch(() => {})
      .then(() => initRecordings())
      .then(() => AsyncStorage.getItem(STORAGE_KEY))
      .then((raw) => {
        if (raw) applySaved(JSON.parse(raw) as Partial<Saved>);
      })
      .catch(() => {})
      .finally(() => setReady(true));
    const timer = setInterval(() => setTick((t) => t + 1), 60_000);
    // Tapping a reminder opens that session.
    const unsubscribe = onReminderTapped((k) => {
      setTab('today');
      setActiveSession(k);
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const data: Saved = { words, clockOffset, routine, deletedIds };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [words, clockOffset, routine, deletedIds, ready]);

  // Keep scheduled reminders in step with the chosen times (only while reminders are on).
  const timesKey = JSON.stringify(routine.times);
  useEffect(() => {
    if (!ready || !routine.remindersOn) return;
    scheduleRoutineReminders(true, routine.times);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, routine.remindersOn, timesKey]);

  const now = useCallback(() => Date.now() + clockOffset, [clockOffset]);

  function applySaved(saved: Partial<Saved>) {
    setWords(merge(saved.words, saved.deletedIds));
    setDeletedIds(saved.deletedIds ?? []);
    setClockOffset(saved.clockOffset ?? 0);
    setRoutine(saved.routine ? { ...defaultRoutine(), ...saved.routine } : defaultRoutine());
  }

  const update = useCallback((id: string, fn: (w: Word) => Word) => {
    setWords((ws) => ws.map((w) => (w.id === id ? fn(w) : w)));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      words,
      clockOffset,
      now,
      tab,
      setTab,
      learn: (id) => update(id, (w) => introduce(w, now())),
      grade: (id, g) => update(id, (w) => applyGrade(g, w, now())),
      // Practising a word you haven't learned yet counts as learning it.
      practice: (id, g) => update(id, (w) => applyPractice(g, isNew(w) ? introduce(w, now()) : w, now())),
      setQueued: (ids, queued) => {
        const set = new Set(ids);
        setWords((ws) => ws.map((w) => (set.has(w.id) ? { ...w, queued } : w)));
      },
      saveWord: (word) =>
        setWords((ws) => {
          const exists = ws.some((w) => w.id === word.id);
          if (exists) return ws.map((w) => (w.id === word.id ? word : w));
          const order = Math.max(0, ...ws.map((w) => w.order)) + 1;
          return [...ws, { ...word, order }];
        }),
      stopLearning: (ids) => {
        const set = new Set(ids);
        setWords((ws) => ws.map((w) => (set.has(w.id) ? { ...reset(w), queued: false } : w)));
      },
      setListen: (ids, listen) => {
        const set = new Set(ids);
        setWords((ws) => ws.map((w) => (set.has(w.id) ? { ...w, listen } : w)));
      },
      setStarred: (ids, starred) => {
        const set = new Set(ids);
        setWords((ws) => ws.map((w) => (set.has(w.id) ? { ...w, starred } : w)));
      },
      deleteWords: (ids) => {
        const set = new Set(ids);
        words.filter((w) => set.has(w.id)).forEach((w) => {
          deleteRecording(w.wordAudio);
          deleteRecording(w.exampleAudio);
        });
        const builtIn = ids.filter((id) => originalOf(id));
        if (builtIn.length) setDeletedIds((d) => [...new Set([...d, ...builtIn])]);
        setWords((ws) => ws.filter((w) => !set.has(w.id)));
      },
      deletedCount: deletedIds.length,
      restoreDeleted: () => {
        const back = SEED.filter((w) => deletedIds.includes(w.id));
        setWords((ws) => {
          const maxOrder = Math.max(0, ...ws.map((w) => w.order));
          return [...ws, ...back.map((w, i) => ({ ...w, order: maxOrder + 1 + i }))];
        });
        setDeletedIds([]);
      },
      restoreOriginal: (id) => {
        const original = originalOf(id);
        if (!original) return;
        update(id, (w) => ({
          ...w,
          german: original.german,
          article: original.article,
          plural: original.plural,
          english: original.english,
          example: original.example,
          exampleTranslation: original.exampleTranslation,
          topic: original.topic,
          level: original.level,
          tip: original.tip,
        }));
      },
      routine,
      activeSession,
      openSession: setActiveSession,
      completeSession: (k) =>
        setRoutine((r) => {
          const key = dayKey(now());
          // Keep only the last 60 days of history.
          const days = Object.keys(r.log).sort().slice(-59);
          const log: RoutineState['log'] = {};
          days.forEach((d) => (log[d] = r.log[d]));
          log[key] = { ...(r.log[key] ?? {}), [k]: now() };
          return { ...r, log };
        }),
      setRemindersOn: async (on) => {
        const ok = await scheduleRoutineReminders(on, routine.times);
        setRoutine((r) => ({ ...r, remindersOn: on && ok }));
        return ok;
      },
      setReminderTime: (k, t) => setRoutine((r) => ({ ...r, times: { ...r.times, [k]: t } })),
      skipAhead: (ms) => setClockOffset((o) => o + ms),
      resetClock: () => setClockOffset(0),
      resetAll: () => {
        setWords((ws) => ws.map(reset));
        setClockOffset(0);
      },
      lang,
      setLang: (l) => {
        applyLang(l);
        setLangState(l);
        AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
        // Reminder texts are written when they are scheduled, so schedule them again in the new language.
        if (routine.remindersOn) scheduleRoutineReminders(true, routine.times);
      },
      settingsOpen,
      openSettings,
      exportBackup: async () => {
        const b = await buildBackup({ words, clockOffset, routine, deletedIds });
        const date = new Date().toISOString().slice(0, 10);
        await saveBackupFile(`shadowandrepeat-backup-${date}.json`, b.text);
        return { words: b.words, recordings: b.recordings };
      },
      importBackup: async () => {
        const text = await pickBackupFile();
        if (text == null) return null;
        const b = parseBackup(text);
        const recordings = await restoreRecordings(b);
        const routineData = b.data.routine as RoutineState | undefined;
        applySaved({ ...b.data, routine: routineData });
        // Reminders are scheduled per device: turn them on again here if the backup had them on.
        if (routineData?.remindersOn) {
          const ok = await scheduleRoutineReminders(true, { ...defaultRoutine().times, ...routineData.times });
          if (!ok) setRoutine((r) => ({ ...r, remindersOn: false }));
        }
        return { words: b.data.words.length, recordings };
      },
    }),
    [ready, words, clockOffset, now, tab, update, routine, activeSession, deletedIds, lang, settingsOpen],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
