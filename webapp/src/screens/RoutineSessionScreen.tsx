import { Ionicons } from '@expo/vector-icons';
import { t, tn } from '../i18n';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { saySentence, stopPlayback } from '../audio';
import { Logo, PrimaryButton, SentencePlayer } from '../components';
import { routineWords, sessionInfo, SessionKey } from '../routine';
import { pluralLine, Word, articlePrefix } from '../scheduler';
import { useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';

/** Plays one routine session: hear each word and say it aloud N times (3, 6 or 9). */
export default function RoutineSessionScreen({ session, onClose }: { session: SessionKey; onClose: () => void }) {
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <Session session={session} onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Session({ session, onClose }: { session: SessionKey; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { words, completeSession, setTab } = useStore();
  const info = sessionInfo(session);
  // Freeze the word list when the session starts.
  const [list] = useState<Word[]>(() => routineWords(words));
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const close = () => {
    stopPlayback();
    onClose();
  };

  const word = list[index];
  const doneWithWord = count >= info.reps;
  const isLast = index === list.length - 1;

  const repeat = () => {
    if (!word || doneWithWord) return;
    // Each repetition plays the example sentence (your recording if you made one).
    saySentence(word);
    setCount((c) => c + 1);
  };

  const next = () => {
    stopPlayback();
    if (isLast) {
      completeSession(session);
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setCount(0);
    }
  };

  const header = (
    <View style={[st.topBar, { paddingTop: insets.top, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} onPress={close} hitSlop={8} style={st.closeBtn}>
        <Ionicons name="close" size={26} color={C.ink} />
      </Pressable>
      <View style={st.titleWrap}>
        <Ionicons name={info.icon} size={18} color={C.blue} />
        <Text style={st.barTitle} numberOfLines={1}>
          {info.german} · {info.reps}×
        </Text>
      </View>
      <View style={st.closeBtn} />
    </View>
  );

  const side = { paddingLeft: insets.left + 24, paddingRight: insets.right + 24 };

  if (list.length === 0) {
    return (
      <View style={st.fill}>
        {header}
        <View style={[st.center, side]}>
          <Logo size={64} />
          <Text style={st.bigTitle}>{t('No words to repeat yet')}</Text>
          <Text style={st.centerText}>{t("The routine repeats your remember list, or the words you're learning. Star some words or learn a few, then come back.")}</Text>
          <View style={{ alignSelf: 'stretch' }}>
            <PrimaryButton
              title={t('Go to Learn')}
              onPress={() => {
                close();
                setTab('learn');
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  if (finished) {
    return (
      <View style={st.fill}>
        {header}
        <View style={[st.center, side]}>
          <View style={st.doneIcon}>
            <Ionicons name="checkmark" size={44} color={C.onAccent} />
          </View>
          <Text style={st.bigTitle}>{info.german} geschafft!</Text>
          <Text style={st.centerText}>
            {tn(list.length, '{n} word × {reps} = {total} repetitions.', '{n} words × {reps} = {total} repetitions.', { reps: info.reps, total: list.length * info.reps })}
            {session === 'evening' ? ` ${t('Sleep well — your brain keeps practising overnight.')}` : ''}
          </Text>
          <View style={{ alignSelf: 'stretch' }}>
            <PrimaryButton title={t('Done')} onPress={close} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={st.fill}>
      {header}
      <ScrollView contentContainerStyle={[st.content, side]}>
        <View style={st.progressRow}>
          <View style={st.track}>
            <View style={[st.trackFill, { width: `${((index + (doneWithWord ? 1 : 0)) / list.length) * 100}%` }]} />
          </View>
          <Text style={st.counter}>
            {index + 1}/{list.length}
          </Text>
        </View>

        <View style={st.card}>
          <View style={{ gap: 6 }}>
            <Text style={st.sub}>{word.english}</Text>
            <Text style={st.german} numberOfLines={1} adjustsFontSizeToFit>
              <Text style={{ color: ARTICLE_STYLE[word.article].color }}>{articlePrefix(word)}</Text>
              {word.german}
            </Text>
            <Text style={st.sub}>{pluralLine(word)}</Text>
          </View>
          <SentencePlayer word={word} />
        </View>

        <View style={{ gap: 12, alignItems: 'center' }}>
          <Text style={st.instruction}>
            {doneWithWord ? 'Gut gemacht!' : word.example.trim() ? t('Listen to the sentence, then say it out loud.') : t('Listen, then say it out loud.')}
          </Text>
          <View style={st.dots} accessible accessibilityLabel={t('{i} of {n} repetitions', { i: count, n: info.reps })}>
            {Array.from({ length: info.reps }, (_, i) => (
              <View key={i} style={[st.dot, i < count && st.dotOn]} />
            ))}
          </View>
        </View>

      </ScrollView>

      <View style={[st.bottomBar, side, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {doneWithWord ? (
          <PrimaryButton title={isLast ? t('Finish session') : t('Next word')} icon={isLast ? 'checkmark' : 'arrow-forward'} onPress={next} />
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Hear and repeat, {i} of {n}', { i: count, n: info.reps })}
              onPress={repeat}
              style={({ pressed }) => [st.repeatBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="repeat" size={22} color={C.onAccent} />
              <Text style={st.repeatText}>
                {t('Hear & repeat')} · {count + 1}/{info.reps}
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={next} style={st.skip}>
              <Text style={st.skipText}>{isLast ? t('Skip & finish') : t('Skip word')}</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.ground,
  },
  closeBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  barTitle: { fontSize: 17, fontWeight: '600', color: C.ink },
  content: { paddingTop: 20, paddingBottom: 24, gap: 24 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: C.blue, borderRadius: 4 },
  counter: { fontSize: 15, fontWeight: '600', color: C.muted, minWidth: 40, textAlign: 'right' },
  card: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 22, gap: 18 },
  german: { fontSize: 36, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  sub: { fontSize: 16, color: C.muted, lineHeight: 22 },
  example: { flexDirection: 'row', gap: 8, backgroundColor: C.ground, borderRadius: 14, padding: 14, alignItems: 'flex-start' },
  exampleText: { flex: 1, fontSize: 16, color: C.ink, lineHeight: 22 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: 16,
    borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, minHeight: 64,
  },
  toggleTitle: { fontSize: 15, fontWeight: '600', color: C.ink },
  toggleSub: { fontSize: 13, color: C.muted },
  instruction: { fontSize: 16, fontWeight: '600', color: C.ink, textAlign: 'center' },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, maxWidth: 260 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: C.blueSoft, backgroundColor: C.ground },
  dotOn: { backgroundColor: C.blue, borderColor: C.blue },
  bottomBar: { paddingTop: 12, gap: 4, backgroundColor: C.ground, borderTopWidth: 1, borderTopColor: C.line },
  repeatBtn: {
    minHeight: 60, borderRadius: 16, backgroundColor: C.blue, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 10,
  },
  repeatText: { fontSize: 18, fontWeight: '700', color: C.onAccent },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontSize: 15, fontWeight: '600', color: C.blue },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  bigTitle: { fontSize: 28, fontWeight: '800', color: C.ink, textAlign: 'center' },
  centerText: { fontSize: 16, color: C.muted, textAlign: 'center', lineHeight: 22 },
  doneIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center' },
});
