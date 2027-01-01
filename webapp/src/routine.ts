import type { Ionicons } from '@expo/vector-icons';
import { isNew, Word } from './scheduler';

// The 3-6-9 routine: three short sessions a day on top of the Ebbinghaus reviews.
// Each word is heard and said aloud 3× in the morning, 6× in the afternoon and 9× before bed.

export type SessionKey = 'morning' | 'afternoon' | 'evening';

export interface SessionInfo {
  key: SessionKey;
  title: string;
  german: string;
  reps: number;
  icon: keyof typeof Ionicons.glyphMap;
  /** Default reminder time. */
  hour: number;
  minute: number;
}

export const SESSIONS: SessionInfo[] = [
  { key: 'morning', title: 'Morning', german: 'Morgens', reps: 3, icon: 'sunny-outline', hour: 8, minute: 0 },
  { key: 'afternoon', title: 'Afternoon', german: 'Nachmittags', reps: 6, icon: 'partly-sunny-outline', hour: 14, minute: 0 },
  { key: 'evening', title: 'Before bed', german: 'Vor dem Schlafen', reps: 9, icon: 'moon-outline', hour: 21, minute: 30 },
];

export const sessionInfo = (key: SessionKey) => SESSIONS.find((s) => s.key === key)!;

/** Which session fits the time of day: before 12 → morning, 12–17 → afternoon, after → before bed. */
export function currentSession(now: number): SessionKey {
  const h = new Date(now).getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export interface ReminderTime {
  hour: number;
  minute: number;
}

export interface RoutineState {
  /** Finished sessions per day: { "2026-12-01": { morning: <time>, ... } } */
  log: Record<string, Partial<Record<SessionKey, number>>>;
  remindersOn: boolean;
  times: Record<SessionKey, ReminderTime>;
}

export const defaultRoutine = (): RoutineState => ({
  log: {},
  remindersOn: false,
  times: {
    morning: { hour: 8, minute: 0 },
    afternoon: { hour: 14, minute: 0 },
    evening: { hour: 21, minute: 30 },
  },
});

export function dayKey(t: number): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const MAX_ROUTINE_WORDS = 10;

export const MAX_LIST_WORDS = 20;

/**
 * Today's routine words: your remember list if you have one (up to 20 words).
 * Otherwise the freshest words you are learning (first stages, where repetition
 * helps most), newest first, falling back to your most recently learned words.
 */
export function routineWords(words: Word[]): Word[] {
  const list = words.filter((w) => w.starred);
  if (list.length) return list.sort((a, b) => a.order - b.order).slice(0, MAX_LIST_WORDS);
  const learned = words.filter((w) => !isNew(w));
  const byRecent = (a: Word, b: Word) => (b.introducedAt ?? 0) - (a.introducedAt ?? 0);
  const fresh = learned.filter((w) => w.stage <= 2).sort(byRecent);
  const pick = fresh.length ? fresh : [...learned].sort(byRecent);
  return pick.slice(0, MAX_ROUTINE_WORDS);
}

export const formatTime = ({ hour, minute }: ReminderTime) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

/** Move a time by ±minutes, wrapping around midnight. */
export function shiftTime(t: ReminderTime, minutes: number): ReminderTime {
  const total = (((t.hour * 60 + t.minute + minutes) % 1440) + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}
