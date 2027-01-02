// Ebbinghaus-style scheduler.
import { t, tn } from './i18n';
//
// Recall decays as R(t) = e^(-t/S). Each stage has an interval; the stability S
// is chosen so recall reaches TARGET_RECALL exactly when the interval ends,
// i.e. the word comes back just before you would forget it.

/** 'none' = no article: adjectives, adverbs and other words that aren't nouns. */
export type Article = 'der' | 'die' | 'das' | 'none';
/** The three noun articles. */
export const ARTICLES: Article[] = ['der', 'die', 'das'];
/** Every answer the learner can pick, including "no article". */
export const ALL_ARTICLES: Article[] = ['der', 'die', 'das', 'none'];
export const GENDER: Record<Article, string> = {
  der: 'masculine noun', die: 'feminine noun', das: 'neuter noun', none: 'adjective / adverb',
};
/** How an article is written on buttons and labels. */
export const articleLabel = (a: Article) => (a === 'none' ? t('no article') : a);
/** 'masculine noun', 'feminine noun'… in the app language. */
export const genderLabel = (a: Article) => t(GENDER[a]);
/** The article with a trailing space, or nothing for words without one. */
export const articlePrefix = (w: Word) => (w.article === 'none' ? '' : `${w.article} `);

export type Grade = 'again' | 'hard' | 'good' | 'easy';
export const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

export type AnswerResult = 'correct' | 'wrongArticle' | 'wrongWord' | 'skipped';

/** Where a sentence comes from: a series, film, podcast, song… */
export interface WordSource {
  /** "Dark (Netflix)", "Easy German podcast", … */
  title?: string;
  /** Season and episode as typed; "2-1", "2x1" or "s2e1" are shown as "S2 E1". */
  episode?: string;
  /** Moment in the episode, e.g. "12:30". */
  time?: string;
  /** Optional link to the episode or clip. */
  url?: string;
}

/** "2-1", "2x01", "S02E01", "2.1" → "S2 E1". Anything else is kept as typed. */
export function formatEpisode(e?: string): string {
  const v = (e ?? '').trim();
  const m = v.match(/^s?\s*(\d{1,3})\s*(?:[-x.\/:,e]|\s)\s*(?:e|ep\.?\s*)?(\d{1,4})$/i);
  return m ? `S${+m[1]} E${+m[2]}` : v;
}

/** "12.30", "1230" → "12:30"; "1:02:03" stays. Anything else is kept as typed. */
export function formatTime(t?: string): string {
  const v = (t ?? '').trim().replace(/[.,]/g, ':');
  if (/^\d{3,4}$/.test(v)) return `${v.slice(0, -2)}:${v.slice(-2)}`;
  return v;
}

/** Tidies a source from the edit form; returns undefined when it is empty. */
export function cleanSource(s?: WordSource): WordSource | undefined {
  if (!s) return undefined;
  const out: WordSource = {
    title: s.title?.trim() || undefined,
    episode: formatEpisode(s.episode) || undefined,
    time: formatTime(s.time) || undefined,
    url: s.url?.trim() || undefined,
  };
  if (out.url && !/^https?:\/\//i.test(out.url)) out.url = `https://${out.url}`;
  return out.title || out.episode || out.time || out.url ? out : undefined;
}

/** "Dark (Netflix) · S2 E1 · 12:30" */
export const sourceLine = (s?: WordSource) =>
  s ? [s.title, formatEpisode(s.episode), formatTime(s.time)].filter(Boolean).join(' · ') : '';

export interface Word {
  id: string;
  german: string;
  article: Article;
  plural: string;
  english: string;
  example: string;
  exampleTranslation: string;
  topic: string;
  level: string;
  tip?: string;
  order: number;
  /** Picked in the Words tab for learning. */
  queued: boolean;
  /** Added by the user. */
  custom?: boolean;
  /** On the user's remember list (used by extra practice and the 3-6-9 routine). */
  starred?: boolean;
  /** On the listen list. Unset = automatically in it once the sentence has your recording. */
  listen?: boolean;
  /** File names of the user's own recordings (in the app's recordings folder). */
  wordAudio?: string;
  exampleAudio?: string;
  /** Where the user heard the sentence, e.g. a Netflix series at a moment in an episode. */
  source?: WordSource;

  // Spaced-repetition state (all times in ms since epoch)
  introducedAt?: number;
  stage: number;
  /** Memory stability S in ms. */
  stability: number;
  lastReviewed?: number;
  dueDate?: number;
  reviewCount: number;
  lapses: number;
  /** Extra practice rounds done before the word was due. */
  practiceCount?: number;
  /** Every refresh (first learn + each review)… */
  reviewDates: number[];
  /** …and the stability afterwards. Used to redraw the forgetting curve. */
  reviewStabilities: number[];
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const TARGET_RECALL = 0.8;
export const RELEARN_INTERVAL = 10 * MINUTE;
export const INTERVALS = [20 * MINUTE, 1 * DAY, 2 * DAY, 6 * DAY, 14 * DAY, 31 * DAY, 90 * DAY, 180 * DAY];
export const MAX_STAGE = INTERVALS.length - 1;

export const isNew = (w: Word) => w.introducedAt === undefined;
/** On the listen list: chosen by the user, or (if never chosen) any word with a sentence recording. */
export const isInListen = (w: Word) => w.listen ?? !!w.exampleAudio;
/** New and picked for learning: shows up in the Learn tab. */
export const isLearnable = (w: Word) => isNew(w) && w.queued;
export const fullForm = (w: Word) => `${articlePrefix(w)}${w.german}`;
export const pluralLine = (w: Word) =>
  w.article === 'none' ? t(GENDER.none) : w.plural ? t('Plural: {plural}', { plural: w.plural }) : t('No plural');
export const isDue = (w: Word, now: number) => !isNew(w) && (w.dueDate ?? Infinity) <= now;

export const stabilityFor = (interval: number) => interval / -Math.log(TARGET_RECALL);

/** Predicted probability of recalling the word right now. */
export function recall(w: Word, now: number): number {
  if (w.lastReviewed === undefined || w.stability <= 0) return 0;
  const elapsed = Math.max(0, now - w.lastReviewed);
  return Math.exp(-elapsed / w.stability);
}

/** What a grade would do, without applying it (used to label the buttons). */
export function outcome(grade: Grade, w: Word): { stage: number; interval: number } {
  const current = Math.min(Math.max(w.stage, 0), MAX_STAGE);
  switch (grade) {
    case 'again':
      return { stage: 0, interval: RELEARN_INTERVAL };
    case 'hard':
      return { stage: current, interval: Math.max(RELEARN_INTERVAL, INTERVALS[current] * 1.2) };
    case 'good': {
      const next = Math.min(current + 1, MAX_STAGE);
      return { stage: next, interval: INTERVALS[next] };
    }
    case 'easy': {
      const next = Math.min(current + 2, MAX_STAGE);
      return { stage: next, interval: INTERVALS[next] };
    }
  }
}

function record(w: Word, stage: number, interval: number, now: number): Word {
  const s = stabilityFor(interval);
  return {
    ...w,
    stage,
    stability: s,
    lastReviewed: now,
    dueDate: now + interval,
    reviewDates: [...w.reviewDates, now],
    reviewStabilities: [...w.reviewStabilities, s],
  };
}

export function introduce(w: Word, now: number): Word {
  return record({ ...w, introducedAt: now }, 0, INTERVALS[0], now);
}

export function applyGrade(grade: Grade, w: Word, now: number): Word {
  const o = outcome(grade, w);
  const updated = { ...w, reviewCount: w.reviewCount + 1, lapses: w.lapses + (grade === 'again' ? 1 : 0) };
  return record(updated, o.stage, o.interval, now);
}

/**
 * Extra practice on a word that isn't due yet. Reviewing early doesn't prove the memory
 * survived the full gap, so a remembered word keeps its schedule; a forgotten one ("Again")
 * restarts at 10 minutes like a normal review.
 */
export function applyPractice(grade: Grade, w: Word, now: number): Word {
  if (grade === 'again') return applyGrade('again', w, now);
  return { ...w, practiceCount: (w.practiceCount ?? 0) + 1 };
}

export function reset(w: Word): Word {
  return {
    ...w,
    introducedAt: undefined,
    stage: 0,
    stability: 0,
    lastReviewed: undefined,
    dueDate: undefined,
    reviewCount: 0,
    lapses: 0,
    reviewDates: [],
    reviewStabilities: [],
  };
}

export function suggestedGrade(r: AnswerResult): Grade {
  if (r === 'correct') return 'good';
  if (r === 'wrongArticle') return 'hard';
  return 'again';
}

// MARK: Answer checking

/** Accept "ae" for "ä", "ss" for "ß" etc. so learners without a German keyboard aren't punished. */
const normalize = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

export function check(input: string, w: Word): AnswerResult {
  const parts = input.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'skipped';

  let typedArticle: string | undefined;
  let noun = parts;
  if (parts.length >= 2 && (ARTICLES as string[]).includes(parts[0])) {
    typedArticle = parts[0];
    noun = parts.slice(1);
  }
  if (normalize(noun.join(' ')) !== normalize(w.german)) return 'wrongWord';
  if (w.article === 'none') return typedArticle ? 'wrongArticle' : 'correct';
  return typedArticle === w.article ? 'correct' : 'wrongArticle';
}

// MARK: Formatting

/**
 * "2 days", or with `form` "in 2 days" / "2 days ago". The forms are separate texts because
 * other languages change the words (German: "2 Tage", "in 2 Tagen", "vor 2 Tagen").
 */
export function formatInterval(ms: number, form: 'plain' | 'in' | 'ago' = 'plain'): string {
  const f = (one: string, other: string, n: number) =>
    form === 'in' ? tn(n, `in ${one}`, `in ${other}`) : form === 'ago' ? tn(n, `${one} ago`, `${other} ago`) : tn(n, one, other);
  if (ms < HOUR) return f('{n} min', '{n} min', Math.round(ms / MINUTE));
  if (ms < DAY) return f('{n} h', '{n} h', Math.round(ms / HOUR));
  const days = Math.round(ms / DAY);
  if (days < 14) return f('{n} day', '{n} days', days);
  if (days < 30) return f('{n} week', '{n} weeks', Math.floor(days / 7));
  const months = Math.round(days / 30);
  return f('{n} month', '{n} months', months);
}

export function relative(date: number, now: number): string {
  const diff = date - now;
  const abs = Math.abs(diff);
  if (abs < MINUTE) return t('now');
  return formatInterval(abs, diff > 0 ? 'in' : 'ago');
}
