import * as Notifications from 'expo-notifications';
import { t } from './i18n';
import { Platform } from 'react-native';
import { ReminderTime, SESSIONS, SessionKey } from './routine';

const CHANNEL = 'routine';

export const remindersSupported = true;

// Show the reminder even when the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: t('Daily 3-6-9 routine'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Replaces all routine reminders with one daily reminder per session.
 * Returns false if the user didn't allow notifications.
 */
export async function scheduleRoutineReminders(
  enabled: boolean,
  times: Record<SessionKey, ReminderTime>,
): Promise<boolean> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return true;
    if (!(await ensurePermission())) return false;
    for (const s of SESSIONS) {
      const time = times[s.key];
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${s.german} · ${t('{n}× repeat', { n: s.reps })}`,
          body: t('Time for your routine ({session}): hear and say each word {n} times.', { session: t(s.title), n: s.reps }),
          data: { session: s.key },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: time.hour,
          minute: time.minute,
          channelId: CHANNEL,
        },
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** Calls back with the session key when the user taps a reminder. */
export function onReminderTapped(cb: (session: SessionKey) => void): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const session = response.notification.request.content.data?.session as SessionKey | undefined;
    if (session) cb(session);
  });
  return () => sub.remove();
}
