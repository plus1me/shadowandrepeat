// Runs in Node via tsx (not part of the app type check, see tsconfig "exclude").
// Checks that every text the app translates has a German and a Turkish translation,
// and that the {placeholders} match. Run with `npm test`.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import de from '../src/locales/de.json';
import tr from '../src/locales/tr.json';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

const STR = String.raw`'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"`;
const unq = (m: RegExpExecArray, i: number) => (m[i] ?? m[i + 1] ?? '').replace(/\\(['"\\])/g, '$1');

/** Keys used in code, plus texts that are translated indirectly (tabs, sessions, labels, errors). */
export function usedKeys(): Set<string> {
  const keys = new Set<string>();
  const sources = [...files(join(__dirname, '../src')), join(__dirname, '../App.tsx')];
  for (const f of sources) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(new RegExp(String.raw`\b(?:t|tr)\(\s*(?:${STR})`, 'g'))) keys.add(unq(m as RegExpExecArray, 1));
    for (const m of s.matchAll(new RegExp(String.raw`\btn\([^,]+,\s*(?:${STR})\s*,\s*(?:${STR})`, 'g'))) {
      keys.add(unq(m as RegExpExecArray, 1));
      keys.add(unq(m as RegExpExecArray, 3));
    }
  }
  [
    'Today', 'Learn', 'Review', 'Words', 'Progress', // tab bar
    'Morning', 'Afternoon', 'Before bed', // routine sessions
    'masculine noun', 'feminine noun', 'neuter noun', 'adjective / adverb', // article chips
    "This file isn't a Shadow & Repeat backup.",
    'This backup was made with a newer version of the app. Please update the app first.',
    'Sharing is not available on this device.',
  ].forEach((k) => keys.add(k));
  // Time phrases built in formatInterval(): plain, "in …" and "… ago".
  for (const u of ['{n} min', '{n} h', '{n} day', '{n} days', '{n} week', '{n} weeks', '{n} month', '{n} months']) {
    keys.add(u);
    keys.add(`in ${u}`);
    keys.add(`${u} ago`);
  }
  return keys;
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

let problems = 0;
const keys = usedKeys();
for (const [name, dict] of [['de', de], ['tr', tr]] as const) {
  const d = dict as Record<string, string>;
  for (const k of keys) {
    if (!(k in d)) {
      console.log(`✗ ${name}: missing "${k}"`);
      problems++;
    } else if (placeholders(k) !== placeholders(d[k])) {
      console.log(`✗ ${name}: placeholders differ in "${k}" → "${d[k]}"`);
      problems++;
    }
  }
  for (const k of Object.keys(d)) if (!keys.has(k)) console.log(`· ${name}: unused "${k}"`);
}
if (problems) {
  console.log(`${problems} translation problems`);
  process.exit(1);
}
console.log(`translations complete: ${keys.size} texts in English, Deutsch and Türkçe`);
