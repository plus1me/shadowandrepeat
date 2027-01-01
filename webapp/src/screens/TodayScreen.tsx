import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../dialogs';
import { Group, Row } from '../Grouped';
import { RoutineCard } from '../RoutineCard';
import ListenScreen from './ListenScreen';
import { DAY, formatInterval, HOUR, isDue, isInListen, isLearnable, isNew, relative } from '../scheduler';
import { useStore } from '../store';
import { C } from '../theme';

const DE_DATE = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'short' });

/** Today: grouped layout (design B) in the dark "Focus" colours (design C). */
export default function TodayScreen() {
  const { words, now: getNow, setTab, clockOffset, skipAhead, resetClock, resetAll } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [listenOpen, setListenOpen] = useState(false);
  const now = getNow();

  const learned = words.filter((w) => !isNew(w));
  const due = learned.filter((w) => isDue(w, now));
  const canPractise = learned.length > 0 || words.some((w) => w.starred);
  const picked = words.filter(isLearnable);
  const listCount = words.filter((w) => w.starred).length;
  const listenCount = words.filter(isInListen).length;
  const streak = computeStreak(words.flatMap((w) => w.reviewDates), now);

  const nextDue = learned.length ? Math.min(...learned.map((w) => w.dueDate ?? Infinity)) : Infinity;
  const dueNote =
    learned.length === 0
      ? 'Learn a few words to start'
      : due.length > 0
        ? `${learned.length} words learning`
        : `next due ${relative(nextDue, now)}`;

  const confirmReset = () =>
    Alert.alert('Reset all progress?', 'Every word goes back to new.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={st.content}>
      <View style={st.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.date}>{DE_DATE.format(new Date(now)).toUpperCase()}</Text>
          <Text style={st.title}>Today</Text>
        </View>
        <View style={st.streak} accessible accessibilityLabel={`${streak}-day streak`}>
          <Text style={st.streakText}>
            {streak} {streak === 1 ? 'day' : 'days'}
          </Text>
        </View>
        {__DEV__ && (
          <Pressable accessibilityLabel="Debug options" onPress={() => setMenuOpen((o) => !o)} style={st.iconButton}>
            <Ionicons name="ellipsis-horizontal" size={22} color={C.muted} />
          </Pressable>
        )}
      </View>

      {__DEV__ && menuOpen && (
        <View style={st.debug}>
          <Text style={st.debugTitle}>Debug clock{clockOffset ? ` · +${formatInterval(clockOffset)}` : ''}</Text>
          <View style={st.debugRow}>
            {(
              [
                ['+1 h', HOUR],
                ['+1 day', DAY],
                ['+1 week', 7 * DAY],
              ] as const
            ).map(([label, ms]) => (
              <Pressable key={label} onPress={() => skipAhead(ms)} style={st.debugBtn}>
                <Text style={st.debugBtnText}>{label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={resetClock} style={st.debugBtn}>
              <Text style={st.debugBtnText}>Reset clock</Text>
            </Pressable>
            <Pressable onPress={confirmReset} style={st.debugBtn}>
              <Text style={[st.debugBtnText, { color: C.orange }]}>Reset progress</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Review: count on the left, action on the right */}
      <View style={st.dueCard}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.dueLabel}>Due for review</Text>
          <Text style={st.dueCount}>
            {due.length} <Text style={st.dueOf}>{due.length === 1 ? 'word' : 'words'}</Text>
          </Text>
          <Text style={st.dueNote}>{dueNote}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setTab(canPractise ? 'review' : 'learn')}
          style={({ pressed }) => [st.pill, pressed && { opacity: 0.85 }]}
        >
          <Text style={st.pillText}>{canPractise ? 'Start review' : 'Learn'}</Text>
        </Pressable>
      </View>

      <RoutineCard />

      <Group title="Words">
        <Row
          label="Learn new words"
          value={picked.length ? `${picked.length} picked` : 'pick some'}
          onPress={() => setTab(picked.length ? 'learn' : 'words')}
        />
        <Row label="Remember list" value={`${listCount} ${listCount === 1 ? 'word' : 'words'}`} onPress={() => setTab('words')} />
        <Row label="Listen list" value={`${listenCount} ${listenCount === 1 ? 'sentence' : 'sentences'}`} onPress={() => setListenOpen(true)} />
        <Row label="Progress" value={`${learned.length} learned`} onPress={() => setTab('progress')} last />
      </Group>

      {listenOpen && <ListenScreen onClose={() => setListenOpen(false)} />}
    </ScrollView>
  );
}

function computeStreak(dates: number[], now: number): number {
  const dayKey = (t: number) => new Date(t).toDateString();
  const days = new Set(dates.map(dayKey));
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

const st = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, gap: 22 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 4 },
  date: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: C.muted },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5, color: C.ink },
  streak: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: C.inputLine, marginBottom: 4 },
  streakText: { fontSize: 13, fontWeight: '700', color: C.blue },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  debug: { backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, gap: 10 },
  debugTitle: { fontSize: 13, fontWeight: '700', color: C.muted },
  debugRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  debugBtn: { paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 10, backgroundColor: C.inset },
  debugBtnText: { fontSize: 14, fontWeight: '600', color: C.ink },
  dueCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 16,
    backgroundColor: C.white, borderWidth: 1, borderColor: C.line,
  },
  dueLabel: { fontSize: 13, color: C.muted },
  dueCount: { fontSize: 32, fontWeight: '800', color: C.ink },
  dueOf: { fontSize: 15, fontWeight: '500', color: C.muted },
  dueNote: { fontSize: 13, color: C.muted },
  pill: { minHeight: 46, paddingHorizontal: 18, borderRadius: 23, backgroundColor: C.blue, justifyContent: 'center' },
  pillText: { fontSize: 15, fontWeight: '800', color: C.onAccent },
});
