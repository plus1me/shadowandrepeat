import { Ionicons } from '@expo/vector-icons';
import { t } from '../i18n';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { listenTo, stopPlayback } from '../audio';
import { fitSize, SourceTag } from '../components';
import { articlePrefix, fullForm, isInListen, Word } from '../scheduler';
import { useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';

/**
 * Listen list: plays each word's example sentence (your recording if you made one)
 * one after another, hands-free, with no Next button. Words can be added and removed below.
 */
export default function ListenScreen({ onClose }: { onClose: () => void }) {
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <Player onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}

/** Keeps the screen on while something is playing (mounted only then). */
function KeepAwake() {
  useKeepAwake('listen');
  return null;
}

const TIMES = [1, 2, 3] as const;

function Player({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { words, setListen } = useStore();
  const queue = useMemo(() => words.filter(isInListen).sort((a, b) => a.order - b.order), [words]);
  const others = useMemo(
    () =>
      words
        .filter((w) => !isInListen(w))
        // Words with your own sentence recording first.
        .sort((a, b) => Number(!!b.exampleAudio) - Number(!!a.exampleAudio) || a.order - b.order),
    [words],
  );

  const [currentId, setCurrentId] = useState<string | null>(queue[0]?.id ?? null);
  const [playing, setPlaying] = useState(false);
  const [times, setTimes] = useState<(typeof TIMES)[number]>(1);
  const [loop, setLoop] = useState(true);
  const [adding, setAdding] = useState(false);
  // Bumped on every move, so the same word can play again (a one-word list on repeat, or skipping onto itself).
  const [round, setRound] = useState(0);

  const index = Math.max(0, queue.findIndex((w) => w.id === currentId));
  const current: Word | undefined = queue[index];

  // Keep a valid current word when the list changes (e.g. the playing word was removed).
  useEffect(() => {
    if (!queue.length) {
      setCurrentId(null);
      setPlaying(false);
    } else if (!queue.some((w) => w.id === currentId)) {
      setCurrentId(queue[Math.min(index, queue.length - 1)].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue]);

  // The player loop: play the current word, then move on by itself.
  useEffect(() => {
    if (!playing || !current) return;
    listenTo(current, times, () => {
      const next = index + 1;
      if (next < queue.length) setCurrentId(queue[next].id);
      else if (loop) setCurrentId(queue[0].id);
      else return setPlaying(false);
      setRound((r) => r + 1);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, current?.id, round, times, loop, queue.length]);

  // Stop the sound when the player closes or pauses.
  useEffect(() => () => stopPlayback(), []);
  useEffect(() => {
    if (!playing) stopPlayback();
  }, [playing]);

  const go = (delta: number) => {
    if (!queue.length) return;
    const n = (index + delta + queue.length) % queue.length;
    setCurrentId(queue[n].id);
    setRound((r) => r + 1);
  };

  const side = { paddingLeft: insets.left + 20, paddingRight: insets.right + 20 };
  const own = !!current?.exampleAudio;

  return (
    <View style={st.fill}>
      {playing && <KeepAwake />}
      <View style={[st.topBar, { paddingTop: insets.top, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Close')}
          onPress={() => {
            stopPlayback();
            onClose();
          }}
          hitSlop={8}
          style={st.iconBtn}
        >
          <Ionicons name="close" size={26} color={C.ink} />
        </Pressable>
        <Text style={st.barTitle}>{t('Listen')}</Text>
        <View style={st.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={[st.content, side]}>
        {current ? (
          <View style={st.card}>
            <Text style={st.counter}>
              {t('{i} of {n}', { i: index + 1, n: queue.length })}
            </Text>
            <Text style={[st.word, { fontSize: fitSize(articlePrefix(current) + current.german, 40, 12) }]} numberOfLines={1} adjustsFontSizeToFit>
              <Text style={{ color: ARTICLE_STYLE[current.article].color }}>{articlePrefix(current)}</Text>
              {current.german}
            </Text>
            <Text style={st.english}>{current.english}</Text>
            {!!current.example && (
              <View style={st.sentenceBox}>
                <Text style={st.sentence}>{current.example}</Text>
                {!!current.exampleTranslation && <Text style={st.translation}>{current.exampleTranslation}</Text>}
              </View>
            )}
            <Text style={st.voice}>{own ? t('Your voice') : current.example ? t('System voice') : t('Word only · no sentence yet')}</Text>
            <View style={{ alignSelf: 'center' }}>
              <SourceTag word={current} />
            </View>
          </View>
        ) : (
          <View style={[st.card, { alignItems: 'center' }]}>
            <Ionicons name="headset-outline" size={36} color={C.muted} />
            <Text style={st.emptyTitle}>{t('Your listen list is empty')}</Text>
            <Text style={st.emptyText}>{t('Record a sentence for a word and it joins automatically, or add words below.')}</Text>
          </View>
        )}

        {/* Controls */}
        <View style={st.controls}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Previous word')} onPress={() => go(-1)} disabled={!queue.length} style={st.skip}>
            <Ionicons name="play-skip-back" size={26} color={queue.length ? C.ink : C.curveGrey} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? t('Pause') : t('Play the list')}
            disabled={!queue.length}
            onPress={() => setPlaying((p) => !p)}
            style={({ pressed }) => [st.playBtn, !queue.length && { opacity: 0.4 }, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name={playing ? 'pause' : 'play'} size={34} color={C.onAccent} style={!playing && { marginLeft: 4 }} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Next word')} onPress={() => go(1)} disabled={!queue.length} style={st.skip}>
            <Ionicons name="play-skip-forward" size={26} color={queue.length ? C.ink : C.curveGrey} />
          </Pressable>
        </View>

        <View style={st.options}>
          <View style={st.optionRow}>
            <Text style={st.optionLabel}>{t('Each sentence')}</Text>
            <View style={st.segment}>
              {TIMES.map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: times === n }}
                  onPress={() => setTimes(n)}
                  style={[st.segBtn, times === n && st.segOn]}
                >
                  <Text style={[st.segText, times === n && { color: C.onAccent }]}>{n}×</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={[st.optionRow, st.optionLine]}>
            <Text style={st.optionLabel}>{t('Repeat the list')}</Text>
            <Switch value={loop} onValueChange={setLoop} trackColor={{ true: C.blue, false: C.line }} />
          </View>
        </View>

        {/* The list */}
        <View style={st.listHead}>
          <Text style={st.groupTitle}>{t('LISTEN LIST')} · {queue.length}</Text>
        </View>
        {queue.length > 0 && (
          <View style={st.group}>
            {queue.map((w, i) => (
              <View key={w.id} style={[st.row, i < queue.length - 1 && st.rowLine, w.id === current?.id && { backgroundColor: C.blueTint }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Play from {word}', { word: fullForm(w) })}
                  onPress={() => {
                    setCurrentId(w.id);
                    setRound((r) => r + 1);
                    setPlaying(true);
                  }}
                  style={st.rowMain}
                >
                  {w.id === current?.id && playing ? (
                    <Ionicons name="volume-high" size={18} color={C.blue} />
                  ) : (
                    <Text style={st.rowNum}>{i + 1}</Text>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={st.rowWord} numberOfLines={1}>
                      <Text style={{ color: ARTICLE_STYLE[w.article].color }}>{articlePrefix(w)}</Text>
                      {w.german}
                    </Text>
                    <Text style={st.rowSub} numberOfLines={1}>
                      {w.exampleAudio ? t('your voice') : w.example ? t('system voice') : t('no sentence')}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Remove {word} from listen list', { word: fullForm(w) })}
                  onPress={() => setListen([w.id], false)}
                  style={st.rowAction}
                >
                  <Ionicons name="remove-circle-outline" size={22} color={C.orange} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Pressable accessibilityRole="button" onPress={() => setAdding((a) => !a)} style={st.addToggle}>
          <Ionicons name={adding ? 'chevron-up' : 'add-circle-outline'} size={20} color={C.blue} />
          <Text style={st.addToggleText}>{adding ? t('Hide words') : t('Add words')}</Text>
        </Pressable>

        {adding && (
          <View style={st.group}>
            {others.length === 0 && <Text style={[st.rowSub, { padding: 16 }]}>{t('Every word is already on the list.')}</Text>}
            {others.map((w, i) => (
              <View key={w.id} style={[st.row, i < others.length - 1 && st.rowLine]}>
                <View style={[st.rowMain, { paddingLeft: 16 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.rowWord} numberOfLines={1}>
                      <Text style={{ color: ARTICLE_STYLE[w.article].color }}>{articlePrefix(w)}</Text>
                      {w.german}
                    </Text>
                    <Text style={st.rowSub} numberOfLines={1}>
                      {w.english} · {w.exampleAudio ? t('your voice') : w.example ? t('system voice') : t('no sentence')}
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Add {word} to listen list', { word: fullForm(w) })}
                  onPress={() => setListen([w.id], true)}
                  style={st.rowAction}
                >
                  <Ionicons name="add-circle" size={24} color={C.blue} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: Math.max(insets.bottom, 16) }} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  topBar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.ground },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  barTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.ink },
  content: { paddingTop: 20, gap: 18 },
  card: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 22, gap: 10 },
  counter: { fontSize: 13, color: C.muted, textAlign: 'center' },
  word: { fontSize: 40, fontWeight: '800', letterSpacing: -0.5, color: C.ink, textAlign: 'center' },
  english: { fontSize: 17, color: C.muted, textAlign: 'center' },
  sentenceBox: { backgroundColor: C.inset, borderRadius: 14, padding: 16, gap: 4, marginTop: 6 },
  sentence: { fontSize: 18, lineHeight: 26, color: C.ink },
  translation: { fontSize: 14, color: C.muted },
  voice: { fontSize: 12, color: C.muted, textAlign: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.ink, marginTop: 6 },
  emptyText: { fontSize: 14, lineHeight: 20, color: C.muted, textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  skip: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  playBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  options: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  optionLine: { borderTopWidth: 1, borderTopColor: C.line },
  optionLabel: { fontSize: 16, color: C.ink },
  segment: { flexDirection: 'row', backgroundColor: C.inset, borderRadius: 10, padding: 3, gap: 3 },
  segBtn: { minWidth: 44, minHeight: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.blue },
  segText: { fontSize: 14, fontWeight: '700', color: C.muted },
  listHead: { paddingHorizontal: 16, marginBottom: -10 },
  groupTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: C.muted },
  group: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.line },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, minHeight: 58 },
  rowNum: { width: 18, fontSize: 13, color: C.muted, textAlign: 'center' },
  rowWord: { fontSize: 16, fontWeight: '600', color: C.ink },
  rowSub: { fontSize: 13, color: C.muted },
  rowAction: { width: 52, minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  addToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  addToggleText: { fontSize: 15, fontWeight: '700', color: C.blue },
});
