import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasOwnSentence } from '../audio';
import { Alert } from '../dialogs';
import { Group, Row } from '../Grouped';
import { LANGUAGES, t, tn } from '../i18n';
import { useStore } from '../store';
import { C } from '../theme';

/** Settings: app language and backup. Opened from the gear on the Today screen. */
export default function SettingsScreen({ onClose }: { onClose: () => void }) {
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <Settings onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { words, lang, setLang, exportBackup, importBackup } = useStore();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const recordingCount = words.filter(hasOwnSentence).length;
  const side = { paddingLeft: insets.left + 20, paddingRight: insets.right + 20 };

  const download = async () => {
    if (busy) return;
    setBusy('export');
    try {
      await exportBackup();
    } catch (e) {
      Alert.alert(t('Backup failed'), e instanceof Error ? t(e.message) : t('Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  const restore = () => {
    if (busy) return;
    Alert.alert(
      t('Add words from a backup?'),
      t('Words from the backup are added to your list. Nothing on this device is deleted. If you have a word in both, the copy with more progress is kept.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Choose file'),
          onPress: async () => {
            setBusy('import');
            try {
              const r = await importBackup();
              if (r) {
                Alert.alert(
                  t('Backup added'),
                  [
                    tn(r.added, '{n} new word added.', '{n} new words added.'),
                    r.updated ? tn(r.updated, '{n} word updated.', '{n} words updated.') : '',
                    r.recordings ? tn(r.recordings, '{n} recording added.', '{n} recordings added.') : '',
                  ]
                    .filter(Boolean)
                    .join(' '),
                );
              }
            } catch (e) {
              Alert.alert(t("Couldn't add the backup"), e instanceof Error ? t(e.message) : t('Please try again.'));
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={st.fill}>
      <View style={[st.topBar, { paddingTop: insets.top, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} onPress={onClose} hitSlop={8} style={st.iconBtn}>
          <Ionicons name="close" size={26} color={C.ink} />
        </Pressable>
        <Text style={st.barTitle}>{t('Settings')}</Text>
        <View style={st.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={[st.content, side, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <View style={st.card}>
          <Text style={st.cardTitle}>{t('App language')}</Text>
          <View style={st.pills} accessibilityRole="radiogroup">
            {LANGUAGES.map((l) => {
              const on = l.code === lang;
              return (
                <Pressable
                  key={l.code}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setLang(l.code)}
                  style={({ pressed }) => [st.pill, on && st.pillOn, pressed && !on && { backgroundColor: C.inset }]}
                >
                  <Text style={[st.pillText, on && st.pillTextOn]}>{l.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={st.note}>{t('German words and example sentences stay in German.')}</Text>
        </View>

        <Group title={t('Backup')}>
          <Row
            label={busy === 'export' ? t('Preparing backup…') : t('Download backup')}
            value={`${tn(words.length, '{n} word', '{n} words')} · ${tn(recordingCount, '{n} recording', '{n} recordings')}`}
            trailing={<Ionicons name="download-outline" size={18} color={C.blue} />}
            onPress={download}
          />
          <Row
            last
            label={busy === 'import' ? t('Adding…') : t('Add from backup')}
            trailing={<Ionicons name="cloud-upload-outline" size={18} color={C.blue} />}
            onPress={restore}
          />
        </Group>
        <Text style={[st.note, { paddingHorizontal: 16, marginTop: -10 }]}>
          {t('Move your words to another phone or browser: download a backup here, then open the app there and choose Add from backup. Words already there are kept.')}
        </Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  topBar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.ground },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  barTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.ink },
  content: { paddingTop: 20, gap: 24 },
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 18, gap: 14 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: C.ink },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pill: { minHeight: 44, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, borderColor: C.inputLine, justifyContent: 'center' },
  pillOn: { backgroundColor: C.blue, borderColor: C.blue },
  pillText: { fontSize: 16, fontWeight: '600', color: C.ink },
  pillTextOn: { color: C.onAccent },
  note: { fontSize: 13, color: C.muted, lineHeight: 18 },
});
