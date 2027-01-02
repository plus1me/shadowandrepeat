import { ReactNode, useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Alert } from '../dialogs';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteRecording, stopPlayback } from '../audio';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../components';
import { ALL_ARTICLES, Article, cleanSource, fullForm, isInListen, isNew, reset, sourceLine, Word, WordSource } from '../scheduler';
import { originalOf, useStore } from '../store';
import { ARTICLE_STYLE, C } from '../theme';
import { VoiceRecorder } from '../VoiceRecorder';

export function blankWord(topic = 'Meine Wörter'): Word {
  return {
    id: `custom-${Date.now()}`,
    german: '',
    article: 'der',
    plural: '',
    english: '',
    example: '',
    exampleTranslation: '',
    topic,
    level: 'A1',
    order: 0,
    queued: true,
    custom: true,
    stage: 0,
    stability: 0,
    reviewCount: 0,
    lapses: 0,
    reviewDates: [],
    reviewStabilities: [],
  };
}

type Props = { word: Word; isNewWord: boolean; onClose: () => void };

/**
 * Full-screen form to edit a word (or add a new one) and record your own voice.
 * A Modal is a separate native window, so it gets its own SafeAreaProvider:
 * that is what keeps the bars clear of the notch / Dynamic Island / home indicator on every phone.
 */
export default function EditWordScreen(props: Props) {
  const [closing, setClosing] = useState(false);
  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => setClosing(true)}
    >
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <EditWordForm {...props} requestCancel={closing} />
      </SafeAreaProvider>
    </Modal>
  );
}

function EditWordForm({ word, isNewWord, onClose, requestCancel }: Props & { requestCancel: boolean }) {
  const insets = useSafeAreaInsets();
  const { saveWord, deleteWords, restoreOriginal } = useStore();
  const [draft, setDraft] = useState<Word>(word);
  const [recordingField, setRecordingField] = useState<'word' | 'example' | null>(null);
  // Clips recorded in this session that aren't saved yet, so Cancel can clean them up.
  const fresh = useRef(new Set<string>());
  const original = originalOf(word.id);

  const set = <K extends keyof Word>(key: K, value: Word[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSource = (key: keyof WordSource, value: string) =>
    setDraft((d) => ({ ...d, source: { ...d.source, [key]: value } }));

  const setAudio = (key: 'wordAudio' | 'exampleAudio', name: string | undefined) => {
    const previous = draft[key];
    if (previous && fresh.current.has(previous)) {
      deleteRecording(previous);
      fresh.current.delete(previous);
    }
    if (name) fresh.current.add(name);
    set(key, name);
  };

  const close = () => {
    stopPlayback();
    onClose();
  };

  const cancel = () => {
    fresh.current.forEach((n) => deleteRecording(n));
    close();
  };

  // Android back button sets requestCancel via the Modal.
  useEffect(() => {
    if (requestCancel) cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestCancel]);

  const save = () => {
    const german = draft.german.trim();
    if (!german || !draft.english.trim()) {
      Alert.alert(t('Missing word'), t('Please fill in the German word and the English meaning.'));
      return;
    }
    // Delete the old clips that were replaced or removed.
    if (word.wordAudio && word.wordAudio !== draft.wordAudio) deleteRecording(word.wordAudio);
    if (word.exampleAudio && word.exampleAudio !== draft.exampleAudio) deleteRecording(word.exampleAudio);
    saveWord({
      ...draft,
      german,
      english: draft.english.trim(),
      plural: draft.article === 'none' ? '' : draft.plural.trim(),
      example: draft.example.trim(),
      exampleTranslation: draft.exampleTranslation.trim(),
      topic: draft.topic.trim() || 'Meine Wörter',
      tip: draft.tip?.trim() || undefined,
      source: cleanSource(draft.source),
    });
    close();
  };

  const confirmDelete = () =>
    Alert.alert(t('Delete this word?'), t('{word} and its recordings will be removed.', { word: fullForm(draft) }), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Delete'),
        style: 'destructive',
        onPress: () => {
          fresh.current.forEach((n) => deleteRecording(n));
          deleteWords([word.id]);
          close();
        },
      },
    ]);

  const confirmRestore = () =>
    Alert.alert(t('Restore the original text?'), t('Your changes to the text are undone. Recordings and progress stay.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Restore'),
        onPress: () => {
          restoreOriginal(word.id);
          if (original) {
            setDraft((d) => ({
              ...d,
              german: original.german,
              article: original.article,
              plural: original.plural,
              english: original.english,
              example: original.example,
              exampleTranslation: original.exampleTranslation,
              topic: original.topic,
              tip: original.tip,
            }));
          }
        },
      },
    ]);

  const saveDisabled = !!recordingField;

  return (
    <View style={st.fill}>
      <View style={[st.topBar, { paddingTop: insets.top, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Cancel')} onPress={cancel} hitSlop={8} style={st.closeBtn}>
          <Ionicons name="close" size={26} color={C.ink} />
        </Pressable>
        <Text style={st.barTitle} numberOfLines={1}>
          {isNewWord ? t('New word') : t('Edit word')}
        </Text>
        <View style={st.closeBtn} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[st.content, { paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
            <Section title={t('Word')}>
              <Text style={st.fieldLabel}>{t('Article')}</Text>
              <View style={st.articles}>
                {ALL_ARTICLES.map((a: Article) => {
                  const selected = draft.article === a;
                  const style = ARTICLE_STYLE[a];
                  return (
                    <Pressable
                      key={a}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={a === 'none' ? t('No article, adjective or adverb') : a}
                      onPress={() => set('article', a)}
                      style={[
                        st.articleBtn,
                        a === 'none' && st.articleWide,
                        selected
                          ? { backgroundColor: style.tint, borderColor: style.color, borderWidth: 1.5 }
                          : { backgroundColor: C.white, borderColor: C.inputLine, borderWidth: 1 },
                      ]}
                    >
                      <Text style={[st.articleText, { color: selected ? style.color : C.muted }]}>
                        {a === 'none' ? t('No article · adjective / adverb') : a}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Field
                label={t('German')}
                value={draft.german}
                onChange={(v) => set('german', v)}
                placeholder={draft.article === 'none' ? 'schnell' : 'Schmetterling'}
              />
              {draft.article !== 'none' && (
                <Field label={t('Plural')} value={draft.plural} onChange={(v) => set('plural', v)} placeholder="die Schmetterlinge" />
              )}
              <Field label={t('English')} value={draft.english} onChange={(v) => set('english', v)} placeholder="butterfly" />
              <Field label={t('Topic')} value={draft.topic} onChange={(v) => set('topic', v)} placeholder="Tiere" />
            </Section>

            <Section title={t('Example')}>
              <Field
                label={t('Example sentence (German)')}
                value={draft.example}
                onChange={(v) => set('example', v)}
                placeholder="Ein Schmetterling sitzt auf der Blume."
                multiline
              />
              <Field
                label={t('Translation')}
                value={draft.exampleTranslation}
                onChange={(v) => set('exampleTranslation', v)}
                placeholder="A butterfly is sitting on the flower."
                multiline
              />
              <Field
                label={t('Tip (optional)')}
                value={draft.tip ?? ''}
                onChange={(v) => set('tip', v)}
                placeholder="Nouns ending in -ling are masculine."
                multiline
              />
            </Section>

            <Section title={t('Where I heard it')}>
              <Text style={st.switchHint}>{t('Optional. For example a Netflix series, a film, a podcast or a song.')}</Text>
              <Field
                label={t('Series, film or source')}
                value={draft.source?.title ?? ''}
                onChange={(v) => setSource('title', v)}
                placeholder="Dark (Netflix)"
              />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label={t('Season-episode')}
                    value={draft.source?.episode ?? ''}
                    onChange={(v) => setSource('episode', v)}
                    placeholder="2-1"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label={t('Time')}
                    value={draft.source?.time ?? ''}
                    onChange={(v) => setSource('time', v)}
                    placeholder="12:30"
                  />
                </View>
              </View>
              <Field
                label={t('Link (optional)')}
                value={draft.source?.url ?? ''}
                onChange={(v) => setSource('url', v)}
                placeholder="https://www.netflix.com/watch/…"
              />
              {!!sourceLine(cleanSource(draft.source)) && (
                <Text style={st.switchHint}>
                  {t('Shown as:')} {sourceLine(cleanSource(draft.source))}
                </Text>
              )}
            </Section>

            <Section title={t('Sentence recording')}>
              <VoiceRecorder
                hint={draft.example ? t('Say “{sentence}”', { sentence: draft.example }) : t('Write an example sentence first, then record it.')}
                value={draft.exampleAudio}
                fileStem={`${draft.id}-example`}
                fallbackText={draft.example}
                disabled={!draft.example.trim()}
                onRecordingChange={(r) => setRecordingField(r ? 'example' : null)}
                onChange={(n) => setAudio('exampleAudio', n)}
              />
            </Section>

            <Section title={t('Learning')}>
              <View style={st.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={st.switchLabel}>{t('Add to my learning')}</Text>
                  <Text style={st.switchHint}>
                    {isNew(draft) ? t('Shows up in the Learn tab.') : t('In your reviews. Switch off to stop learning it.')}
                  </Text>
                </View>
                <Switch
                  value={draft.queued || !isNew(draft)}
                  onValueChange={(v) => {
                    if (v || isNew(draft)) {
                      set('queued', v);
                      return;
                    }
                    Alert.alert(
                      t('Stop learning this word?'),
                      t('It leaves your reviews and goes back to "not picked". Its review progress is reset when you save.'),
                      [
                        { text: t('Cancel'), style: 'cancel' },
                        { text: t('Stop learning'), style: 'destructive', onPress: () => setDraft((d) => ({ ...reset(d), queued: false })) },
                      ],
                    );
                  }}
                  trackColor={{ true: C.blue, false: C.line }}
                />
              </View>
              <View style={st.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={st.switchLabel}>{t('On my listen list')}</Text>
                  <Text style={st.switchHint}>{t('Plays hands-free in the Listen player.')}</Text>
                </View>
                <Switch
                  value={isInListen(draft)}
                  onValueChange={(v) => set('listen', v)}
                  trackColor={{ true: C.blue, false: C.line }}
                />
              </View>
              <View style={st.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={st.switchLabel}>{t('On my remember list')}</Text>
                  <Text style={st.switchHint}>{t('Used for extra practice and the 3-6-9 routine.')}</Text>
                </View>
                <Switch
                  value={!!draft.starred}
                  onValueChange={(v) => set('starred', v)}
                  trackColor={{ true: C.blue, false: C.line }}
                />
              </View>
            </Section>

            {!isNewWord && (
              <View style={{ gap: 8 }}>
                {original && <PrimaryButton title={t('Restore original text')} fill={C.white} color={C.ink} onPress={confirmRestore} />}
                <PrimaryButton title={t('Delete word')} fill={C.orangeTint} color={C.orangeInk} onPress={confirmDelete} />
              </View>
            )}
        </ScrollView>

        {/* Always-visible actions, kept above the keyboard and the home indicator. */}
        <View
          style={[
            st.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12), paddingLeft: insets.left + 20, paddingRight: insets.right + 20 },
          ]}
        >
          <Pressable accessibilityRole="button" onPress={cancel} style={[st.actionBtn, st.cancelBtn]}>
            <Text style={st.cancelText}>{t('Cancel')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saveDisabled }}
            disabled={saveDisabled}
            onPress={save}
            style={[st.actionBtn, st.saveBtn, saveDisabled && { opacity: 0.5 }]}
          >
            <Text style={st.saveText}>{saveDisabled ? t('Stop recording first') : t('Save')}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={st.section}>
      <Text style={st.sectionTitle}>{title.toUpperCase()}</Text>
      <View style={st.sectionBody}>{children}</View>
    </View>
  );
}

function Field({
  label, value, onChange, placeholder, multiline,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.curveGrey}
        accessibilityLabel={label}
        autoCorrect={false}
        multiline={multiline}
        style={[st.input, multiline && { minHeight: 64, paddingTop: 12, textAlignVertical: 'top' }]}
      />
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
  barTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: C.ink },
  content: { paddingTop: 20, gap: 20, paddingBottom: 24 },
  bottomBar: {
    flexDirection: 'row', gap: 12, paddingTop: 12,
    backgroundColor: C.ground, borderTopWidth: 1, borderTopColor: C.line,
  },
  actionBtn: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  cancelBtn: { flex: 1, backgroundColor: C.white, borderWidth: 1, borderColor: C.inputLine },
  cancelText: { fontSize: 17, fontWeight: '600', color: C.ink },
  saveBtn: { flex: 2, backgroundColor: C.blue },
  saveText: { fontSize: 17, fontWeight: '800', color: C.onAccent },
  section: { gap: 8 },
  sectionTitle: { fontSize: 13, letterSpacing: 0.6, fontWeight: '700', color: C.muted, marginLeft: 4 },
  sectionBody: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, gap: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: C.muted },
  input: {
    minHeight: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: C.inputLine,
    backgroundColor: C.inset, fontSize: 16, color: C.ink,
  },
  articles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  articleWide: { flexBasis: '100%' },
  articleBtn: { flexGrow: 1, flexBasis: 80, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  articleText: { fontSize: 15, fontWeight: '800' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchLabel: { fontSize: 16, fontWeight: '600', color: C.ink },
  switchHint: { fontSize: 13, color: C.muted },
});
