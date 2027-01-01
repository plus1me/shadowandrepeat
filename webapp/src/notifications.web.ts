import { ReminderTime, SessionKey } from './routine';

// Web: scheduled reminders need the phone app. These stand-ins keep the rest of the app unchanged.

export const remindersSupported = false;

export async function scheduleRoutineReminders(
  _enabled: boolean,
  _times: Record<SessionKey, ReminderTime>,
): Promise<boolean> {
  return false;
}

export function onReminderTapped(_cb: (session: SessionKey) => void): () => void {
  return () => {};
}
