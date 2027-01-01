import de from './locales/de.json';
import tr from './locales/tr.json';

// App language. English text is the key; de.json and tr.json hold the translations.
// A missing translation falls back to English, and `npm test` lists any that are missing.

export type Lang = 'en' | 'de' | 'tr';

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'tr', label: 'Türkçe' },
];

const DICTS: Record<Lang, Record<string, string>> = { en: {}, de, tr };
const LOCALES: Record<Lang, string> = { en: 'en-GB', de: 'de-DE', tr: 'tr-TR' };

export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'de' || v === 'tr';

/** The device / browser language, if it is one we support. */
export function deviceLang(): Lang {
  try {
    const nav = typeof navigator !== 'undefined' ? (navigator as { language?: string }).language : undefined;
    const code = (nav || Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2).toLowerCase();
    return isLang(code) ? code : 'en';
  } catch {
    return 'en';
  }
}

let current: Lang = deviceLang();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export const getLang = () => current;
export const locale = () => LOCALES[current];

/** Sets the language used by t(). The store saves the choice and re-renders the app. */
export function applyLang(lang: Lang) {
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

/** Translate. `{name}` placeholders are filled from params. */
export function t(key: string, params?: Record<string, string | number>): string {
  let text = DICTS[current][key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

/** Translate with singular / plural. `{n}` is the count. */
export function tn(n: number, one: string, other: string, params?: Record<string, string | number>): string {
  return t(n === 1 ? one : other, { n, ...params });
}
