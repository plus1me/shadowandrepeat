import { Ionicons } from '@expo/vector-icons';
import { t, tn } from '../i18n';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { saySentence } from '../audio';
import { fitSize, Logo, PrimaryButton, SentencePlayer } from '../components';
import {
  Article, articleLabel, articlePrefix, ARTICLES, formatInterval, Grade, isDue, isNew, outcome, pluralLine, recall,
  relative, Word,
} from '../scheduler';
import { useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';

/** What the learner picked: an article, or "I don't know". */
type Choice = Article | 'unknown';

/**
 * Review: the German noun is shown big, the English small underneath,
 * and the learner taps der / die / das. A right answer counts as "Good"
 * ("Was it hard?" turns it into "Hard"); a wrong one or "I don't know" as "Again".
 */
export default function ReviewScreen() {
  const { words, now: getNow, grade, practice, setTab } = useStore();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [hard, setHard] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  // Extra practice when nothing is due: words done in this round, and whether the user chose to practise.
  const [practiced, setPracticed] = useState<string[]>([]);
  const [practiceChosen, setPracticeChosen] = useState(false);
  const now = getNow();

  const due = words.filter((w) => isDue(w, now)).sort((a, b) => (a.dueDate ?? 0) - (b.dueDate ?? 0));
  const learned = words.filter((w) => !isNew(w));
  // Extra practice uses your remember list if you have one, otherwise all learned words. Weakest first.
  const rememberList = words.filter((w) => w.starred);
  const usingList = rememberList.length > 0;
  const practicePool = usingList ? rememberList : learned;
  const practiceQueue = practicePool
    .filter((w) => !practiced.includes(w.id))
    .sort((a, b) => recall(a, now) - recall(b, now));
  // Nothing due → straight to practice, unless due reviews were just finished
  // (then "All caught up" first, with a button to keep practising).
  const practising = due.length === 0 && (practiceChosen || reviewed === 0);
  const word = due.length ? due[0] : practising ? practiceQueue[0] : undefined;

  if (!word) {
    const nextDue = learned.length ? Math.min(...learned.map((w) => w.dueDate ?? Infinity)) : undefined;
    const parts: string[] = [];
    if (reviewed > 0) parts.push(tn(reviewed, 'You reviewed {n} word.', 'You reviewed {n} words.'));
    if (practiced.length > 0) parts.push(tn(practiced.length, 'You practised {n} word.', 'You practised {n} words.'));
    parts.push(
      nextDue !== undefined && isFinite(nextDue)
        ? t('Next review {time}.', { time: relative(nextDue, now) })
        : t("Learn a few words and they'll show up here right before you'd forget them."),
    );
    return (
      <View style={st.empty}>
        <Logo size={64} />
        <Text style={st.emptyTitle}>{practicePool.length ? t('All caught up') : t('Nothing to review yet')}</Text>
        <Text style={st.emptyText}>{parts.join(' ')}</Text>
        <View style={{ alignSelf: 'stretch', marginTop: 8, gap: 8 }}>
          {practicePool.length > 0 && (
            <PrimaryButton
              title={practiced.length ? t('Practise again') : usingList ? t('Practise my remember list') : t('Practise anyway')}
              icon="refresh"
              onPress={() => {
                setPracticed([]);
                setPracticeChosen(true);
              }}
            />
          )}
          <PrimaryButton
            title={t('Learn new words')}
            fill={practicePool.length ? C.white : C.blue}
            color={practicePool.length ? C.ink : C.onAccent}
            onPress={() => setTab('learn')}
          />
        </View>
      </View>
    );
  }

  const total = practising ? practiced.length + practiceQueue.length : reviewed + due.length;
  const position = practising ? practiced.length : reviewed;
  const answered = choice !== null;
  const correct = choice === word.article;

  const pick = (c: Choice) => {
    if (answered) return;
    setChoice(c);
    saySentence(word);
  };

  const gradeFor = (): Grade => (correct ? (hard ? 'hard' : 'good') : 'again');

  const next = () => {
    const g = gradeFor();
    if (practising) {
      practice(word.id, g);
      setPracticed((ids) => [...ids, word.id]);
    } else {
      grade(word.id, g);
      setReviewed((n) => n + 1);
    }
    setChoice(null);
    setHard(false);
  };

  // "Comes back in …" line under Next.
  const comeBack = (() => {
    if (!correct) return t('Comes back in 10 minutes');
    if (practising) return t('Extra practice · your schedule stays the same');
    return t('Comes back {time}', { time: formatInterval(outcome(gradeFor(), word).interval, 'in') });
  })();

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <ScrollView contentContainerStyle={st.content}>
        <Segments position={position + (answered ? 1 : 0)} total={total} label={`${Math.min(position + 1, total)}/${total}`} />

        {practising && !answered && (
          <Text style={st.practiceNote}>
            {usingList ? t('Practising your remember list') : t('Extra practice')} · {t('nothing is due')}
          </Text>
        )}

        {!answered ? (
          <>
            <Text style={st.kicker}>{t('WHICH ARTICLE?')}</Text>
            <View style={st.askCard}>
              <View style={st.slot}>
                <Text style={st.slotText}>___</Text>
              </View>
              <Text style={[st.bigWord, { fontSize: fitSize(word.german, 52, 9) }]} numberOfLines={1} adjustsFontSizeToFit>
                {word.german}
              </Text>
              <Text style={st.english}>{word.english}</Text>
              <View style={st.topic}>
                <Text style={st.topicText}>{word.topic}</Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <View style={st.status} accessibilityLiveRegion="polite">
              <Ionicons name={correct ? 'checkmark' : 'close'} size={20} color={correct ? C.teal : C.orange} />
              <Text style={[st.statusText, { color: correct ? C.teal : C.orange }]}>
                {correct
                  ? 'Richtig!'
                  : word.article === 'none'
                    ? t('Not quite — no article')
                    : choice === 'unknown'
                      ? t("It's {article}", { article: word.article })
                      : t("Not quite — it's {article}", { article: word.article })}
              </Text>
            </View>
            <View style={st.card}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Text style={[st.answer, { fontSize: fitSize(articlePrefix(word) + word.german, 44, 11) }]} numberOfLines={1} adjustsFontSizeToFit>
                  <Text style={{ color: ARTICLE_STYLE[word.article].color }}>{articlePrefix(word)}</Text>
                  {word.german}
                </Text>
                <Text style={[st.english, { textAlign: 'center' }]}>
                  {word.english} · {pluralLine(word)}
                </Text>
              </View>
              <SentencePlayer word={word} />
              {!correct && !!word.tip && <Text style={st.tip}>{t('Tip:')} {word.tip}</Text>}
            </View>
          </>
        )}
      </ScrollView>

      <View style={st.bottom}>
        <View style={st.choices}>
          {ARTICLES.map((a) => (
            <ArticleButton key={a} article={a} word={word} choice={choice} onPress={() => pick(a)} />
          ))}
        </View>
        {/* For adjectives, adverbs and other words that take no article */}
        <ArticleButton article="none" word={word} choice={choice} onPress={() => pick('none')} wide />
        {!answered ? (
          <Pressable accessibilityRole="button" onPress={() => pick('unknown')} style={st.dontKnow}>
            <Text style={st.dontKnowText}>{t("I don't know")}</Text>
          </Pressable>
        ) : (
          <>
            <PrimaryButton title={t('Next word')} onPress={next} />
            <Text style={st.comeBack}>
              {comeBack}
              {correct && !practising && (
                <Text
                  accessibilityRole="button"
                  onPress={() => setHard((h) => !h)}
                  style={st.hardLink}
                >
                  {hard ? ` · ${t('Marked hard (undo)')}` : ` · ${t('Was it hard?')}`}
                </Text>
              )}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

/** One der/die/das button, showing right/wrong after the answer. */
function ArticleButton({
  article, word, choice, onPress, wide,
}: {
  article: Article; word: Word; choice: Choice | null; onPress: () => void; wide?: boolean;
}) {
  const answered = choice !== null;
  const isRight = article === word.article;
  const isPicked = article === choice;
  const color = ARTICLE_STYLE[article].color;

  let box = st.choice;
  let text = { color };
  let label: string = wide ? t('No article') : article;
  let a11y: string = wide ? t('No article — adjective or adverb') : article;
  if (answered) {
    if (isRight) {
      box = { ...st.choice, ...st.choiceRight };
      text = { color: C.teal };
      a11y = t('{article}, correct', { article });
    } else if (isPicked) {
      box = { ...st.choice, ...st.choiceWrong };
      text = { color: C.orange };
      a11y = t('{article}, your answer, wrong', { article });
    } else {
      box = { ...st.choice, ...st.choiceDim };
      text = { color: C.blueSoft };
    }
    if (isRight && isPicked) label = `${label} ✓`;
    if (isRight) a11y = t('{article}, correct', { article: articleLabel(article) });
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: answered }}
      disabled={answered}
      onPress={onPress}
      style={({ pressed }) => [
        box,
        wide && st.choiceWide,
        !answered && pressed && { opacity: 0.8 },
        answered ? { minHeight: wide ? 44 : 60 } : null,
      ]}
    >
      <Text
        style={[
          st.choiceText,
          text,
          (answered || wide) && { fontSize: wide ? 17 : 20 },
          answered && isPicked && !isRight && { textDecorationLine: 'line-through' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Segmented progress for short sessions, a plain bar for long ones. */
function Segments({ position, total, label }: { position: number; total: number; label: string }) {
  return (
    <View style={st.progressRow}>
      {total <= 12 ? (
        <View style={st.segments}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[st.segment, { backgroundColor: i < position ? C.blue : C.inputLine }]} />
          ))}
        </View>
      ) : (
        <View style={st.track}>
          <View style={[st.fill, { width: `${(position / Math.max(total, 1)) * 100}%` }]} />
        </View>
      )}
      <Text style={st.counter}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: 20, paddingTop: 16, gap: 16, flexGrow: 1 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.inputLine, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.blue },
  counter: { fontSize: 13, color: C.muted, minWidth: 36, textAlign: 'right' },
  practiceNote: { fontSize: 13, color: C.muted, textAlign: 'center' },
  kicker: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: C.muted, textAlign: 'center' },
  askCard: {
    flexGrow: 1, minHeight: 280, maxHeight: 380, backgroundColor: C.white, borderRadius: 20, borderWidth: 1,
    borderColor: C.line, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  slot: {
    minWidth: 96, height: 40, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.blueSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  slotText: { fontSize: 18, fontWeight: '700', color: C.curveGrey },
  bigWord: { fontSize: 52, fontWeight: '800', letterSpacing: -1, color: C.ink, textAlign: 'center' },
  english: { fontSize: 17, color: C.muted, lineHeight: 23 },
  topic: { marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: C.inputLine },
  topicText: { fontSize: 12, color: C.muted },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  statusText: { fontSize: 16, fontWeight: '800' },
  card: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 20, gap: 18 },
  answer: { fontSize: 44, fontWeight: '800', letterSpacing: -1, color: C.ink, textAlign: 'center' },
  tip: { fontSize: 14, lineHeight: 20, color: C.yellowInk },
  bottom: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 10 },
  choices: { flexDirection: 'row', gap: 10 },
  choice: {
    flex: 1, minHeight: 76, borderRadius: 16, borderWidth: 1, borderColor: C.inputLine, backgroundColor: C.white,
    alignItems: 'center', justifyContent: 'center',
  },
  choiceRight: { borderWidth: 2, borderColor: C.teal, backgroundColor: C.tealTint },
  choiceWrong: { borderWidth: 2, borderColor: C.orange, backgroundColor: C.orangeTint },
  choiceDim: { borderColor: C.line, backgroundColor: C.inset },
  choiceText: { fontSize: 24, fontWeight: '800' },
  choiceWide: { flex: 0, minHeight: 52 },
  dontKnow: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dontKnowText: { fontSize: 15, fontWeight: '700', color: C.blue },
  comeBack: { fontSize: 13, color: C.muted, textAlign: 'center', lineHeight: 20 },
  hardLink: { fontWeight: '700', color: C.blue },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: C.ground },
  emptyTitle: { fontSize: 28, fontWeight: '800', color: C.ink },
  emptyText: { fontSize: 16, color: C.muted, textAlign: 'center', lineHeight: 22 },
});
