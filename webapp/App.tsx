import { Ionicons } from '@expo/vector-icons';
import { t as tr } from './src/i18n';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import LearnScreen from './src/screens/LearnScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import ReviewScreen from './src/screens/ReviewScreen';
import RoutineSessionScreen from './src/screens/RoutineSessionScreen';
import TodayScreen from './src/screens/TodayScreen';
import WordsScreen from './src/screens/WordsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { DialogHost } from './src/dialogs';
import { isDue } from './src/scheduler';
import { StoreProvider, Tab, useStore } from './src/store';
import { C } from './src/theme';

const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; active: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'today', label: 'Today', icon: 'home-outline', active: 'home' },
  { key: 'learn', label: 'Learn', icon: 'book-outline', active: 'book' },
  { key: 'review', label: 'Review', icon: 'copy-outline', active: 'copy' },
  { key: 'words', label: 'Words', icon: 'list-outline', active: 'list' },
  { key: 'progress', label: 'Progress', icon: 'analytics-outline', active: 'analytics' },
];

function Shell() {
  const { ready, tab, setTab, words, now, activeSession, openSession } = useStore();
  const dueCount = words.filter((w) => isDue(w, now())).length;

  if (!ready) {
    return (
      <View style={[st.fill, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={C.blue} />
      </View>
    );
  }

  return (
    <SafeAreaView style={st.fill} edges={['top', 'bottom']}>
      <View style={{ flex: 1 }}>
        {tab === 'today' && <TodayScreen />}
        {tab === 'learn' && <LearnScreen />}
        {tab === 'review' && <ReviewScreen />}
        {tab === 'words' && <WordsScreen />}
        {tab === 'progress' && <ProgressScreen />}
      </View>
      <View style={st.tabBar} accessibilityRole="tablist">
        {TABS.map((t) => {
          const selected = tab === t.key;
          const color = selected ? C.blue : C.muted;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(t.key)}
              style={st.tab}
            >
              <View>
                <Ionicons name={selected ? t.active : t.icon} size={24} color={color} />
                {t.key === 'review' && dueCount > 0 && (
                  <View style={st.badge}>
                    <Text style={st.badgeText}>{dueCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[st.tabLabel, { color, fontWeight: selected ? '600' : '500' }]}>{tr(t.label)}</Text>
            </Pressable>
          );
        })}
      </View>
      {activeSession && <RoutineSessionScreen session={activeSession} onClose={() => openSession(null)} />}
    </SafeAreaView>
  );
}

/** Re-renders every screen in the new language when it changes in Settings. */
function LocalizedShell() {
  const { lang } = useStore();
  return <Shell key={lang} />;
}

/** Settings lives outside the re-rendered screens, so it stays open while you switch language. */
function SettingsHost() {
  const { settingsOpen, openSettings } = useStore();
  return settingsOpen ? <SettingsScreen onClose={() => openSettings(false)} /> : null;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        {/* On phones this fills the screen; on a wide browser window the app sits in a centred column. */}
        <View style={st.page}>
          <View style={st.column}>
            <LocalizedShell />
          </View>
        </View>
        <SettingsHost />
        <DialogHost />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  page: { flex: 1, backgroundColor: C.ground, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: 640 },
  tabBar: {
    flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8, paddingBottom: 4,
    backgroundColor: C.ground, borderTopWidth: 1, borderTopColor: C.line,
  },
  tab: { minWidth: 60, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 12 },
  badge: {
    position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: C.onAccent, fontSize: 11, fontWeight: '700' },
});
