import { Ionicons } from '@expo/vector-icons';
import { t, tn } from './i18n';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Alert } from './dialogs';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Group, Row } from './Grouped';
import { remindersSupported } from './notifications';
import { currentSession, dayKey, formatTime, routineWords, SESSIONS, shiftTime } from './routine';
import { useStore } from './store';
import { C } from './theme';

/** Today-screen group for the daily 3-6-9 routine. */
export function RoutineCard() {
  const { words, now: getNow, routine, openSession } = useStore();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const now = getNow();
  const today = routine.log[dayKey(now)] ?? {};
  const current = currentSession(now);
  const count = routineWords(words).length;
  const usingList = words.some((w) => w.starred);
  const doneCount = SESSIONS.filter((s) => today[s.key]).length;

  return (
    <>
      <Group
        title={`${t('3-6-9 routine')} · ${doneCount}/3`}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={routine.remindersOn ? t('Reminders on. Change reminder times') : t('Reminders off. Change reminder times')}
            onPress={() => setSettingsOpen(true)}
            style={st.bell}
          >
            <Ionicons name={routine.remindersOn ? 'notifications' : 'notifications-off-outline'} size={15} color={C.blue} />
            <Text style={st.bellText}>{routine.remindersOn ? t('Reminders on') : t('Reminders')}</Text>
          </Pressable>
        }
      >
        {SESSIONS.map((s, i) => {
          const done = !!today[s.key];
          const isNow = s.key === current && !done;
          return (
            <Row
              key={s.key}
              label={`${t(s.title)} · ${s.reps}×`}
              strong={isNow}
              dim={done}
              last={i === SESSIONS.length - 1}
              value={done ? undefined : routine.remindersOn ? formatTime(routine.times[s.key]) : undefined}
              onPress={() => openSession(s.key)}
              trailing={
                done ? (
                  <Text style={st.done}>{t('Done')}</Text>
                ) : isNow ? (
                  <View style={st.nowPill}>
                    <Text style={st.nowText}>{t('Start')}</Text>
                  </View>
                ) : undefined
              }
            />
          );
        })}
      </Group>
      <Text style={st.caption}>
        {count === 0
          ? t('Learn a few words or star some for your remember list to start the routine.')
          : usingList
            ? t('Hear and repeat your remember list ({n}) — 3, 6 and 9 times a day.', { n: count })
            : tn(count, 'Hear and repeat your newest word — 3, 6 and 9 times a day.', 'Hear and repeat your {n} newest words — 3, 6 and 9 times a day.')}
      </Text>

      {settingsOpen && <ReminderSettings onClose={() => setSettingsOpen(false)} />}
    </>
  );
}

function ReminderSettings({ onClose }: { onClose: () => void }) {
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ReminderSheet onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}

function ReminderSheet({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { routine, setRemindersOn, setReminderTime } = useStore();
  const [busy, setBusy] = useState(false);

  const toggle = async (on: boolean) => {
    if (!remindersSupported) {
      Alert.alert(t('Reminders need the phone app'), t('Routine reminders work in the iPhone and Android app. On the website you can still do every session.'));
      return;
    }
    setBusy(true);
    const ok = await setRemindersOn(on);
    setBusy(false);
    if (on && !ok) {
      Alert.alert(t('Notifications are off'), t('Allow notifications for Shadow & Repeat in Settings to get routine reminders.'));
    }
  };

  return (
    <View style={st.backdrop}>
      <Pressable style={{ flex: 1 }} accessibilityLabel={t('Close')} onPress={onClose} />
      <View style={[st.sheet, { paddingBottom: Math.max(insets.bottom, 16), paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }]}>
        <View style={st.grabber} />
        <Text style={st.sheetTitle}>{t('Routine reminders')}</Text>

        <View style={st.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={st.rowTitle}>{t('Remind me 3 times a day')}</Text>
            <Text style={st.rowSub}>{t('A notification at each session time')}</Text>
          </View>
          <Switch
            value={routine.remindersOn}
            disabled={busy}
            onValueChange={toggle}
            trackColor={{ true: C.blue, false: C.line }}
          />
        </View>

        {SESSIONS.map((s) => {
          const time = routine.times[s.key];
          return (
            <View key={s.key} style={[st.timeRow, !routine.remindersOn && { opacity: 0.5 }]}>
              <Ionicons name={s.icon} size={20} color={C.ink} />
              <View style={{ flex: 1 }}>
                <Text style={st.rowTitle}>{s.german}</Text>
                <Text style={st.rowSub}>
                  {t(s.title)} · {s.reps}×
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('{session} 15 minutes earlier', { session: t(s.title) })}
                disabled={!routine.remindersOn}
                onPress={() => setReminderTime(s.key, shiftTime(time, -15))}
                style={st.step}
              >
                <Ionicons name="remove" size={20} color={C.ink} />
              </Pressable>
              <Text style={st.time} accessibilityLabel={t('{session} at {time}', { session: t(s.title), time: formatTime(time) })}>
                {formatTime(time)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('{session} 15 minutes later', { session: t(s.title) })}
                disabled={!routine.remindersOn}
                onPress={() => setReminderTime(s.key, shiftTime(time, 15))}
                style={st.step}
              >
                <Ionicons name="add" size={20} color={C.ink} />
              </Pressable>
            </View>
          );
        })}

        <Pressable accessibilityRole="button" onPress={onClose} style={st.doneBtn}>
          <Text style={st.doneBtnText}>{t('Done')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bell: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32 },
  caption: { fontSize: 13, lineHeight: 18, color: C.muted, marginTop: -14, paddingHorizontal: 16 },
  done: { fontSize: 14, fontWeight: '700', color: C.teal },
  bellText: { fontSize: 14, fontWeight: '600', color: C.blue },
  card: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  intro: { fontSize: 14, color: C.muted, lineHeight: 20, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.yellowTint, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 16, fontWeight: '600', color: C.ink },
  reps: { color: C.blue, fontWeight: '700' },
  rowSub: { fontSize: 13, color: C.muted },
  doneText: { fontSize: 14, fontWeight: '600', color: C.tealInk },
  nowPill: { backgroundColor: C.blue, borderRadius: 16, paddingHorizontal: 14, minHeight: 32, justifyContent: 'center' },
  nowText: { fontSize: 14, fontWeight: '800', color: C.onAccent },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10, gap: 6 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.inputLine, marginBottom: 8 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, borderTopWidth: 1, borderTopColor: C.line },
  step: {
    width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.inset, borderWidth: 1, borderColor: C.inputLine,
  },
  time: { fontSize: 17, fontWeight: '700', color: C.ink, minWidth: 54, textAlign: 'center', fontVariant: ['tabular-nums'] },
  doneBtn: { minHeight: 52, borderRadius: 14, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  doneBtnText: { fontSize: 17, fontWeight: '800', color: C.onAccent },
});
