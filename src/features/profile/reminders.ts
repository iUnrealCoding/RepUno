import * as Notifications from 'expo-notifications';

import { userDatabase } from '../../db/user';

export type ReminderId = 'workout' | 'meals' | 'weighin';

export type Reminder = {
  id: ReminderId;
  enabled: boolean;
  hour: number;
  minute: number;
};

const DEFAULTS: Reminder[] = [
  { id: 'workout', enabled: false, hour: 18, minute: 0 },
  { id: 'meals', enabled: false, hour: 12, minute: 30 },
  { id: 'weighin', enabled: false, hour: 7, minute: 30 },
];

export async function listReminders(): Promise<Reminder[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: string; enabled: number; hour: number; minute: number }>('SELECT * FROM reminders');
  return DEFAULTS.map((item) => {
    const saved = rows.find((row) => row.id === item.id);
    return saved ? { id: item.id, enabled: saved.enabled === 1, hour: saved.hour, minute: saved.minute } : item;
  });
}

export async function saveReminder(reminder: Reminder, body: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO reminders (id, enabled, hour, minute) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET enabled = excluded.enabled, hour = excluded.hour, minute = excluded.minute',
    reminder.id,
    reminder.enabled ? 1 : 0,
    reminder.hour,
    reminder.minute,
  );
  await Notifications.cancelScheduledNotificationAsync(`reminder-${reminder.id}`).catch(() => undefined);
  if (!reminder.enabled) return;
  const current = await Notifications.getPermissionsAsync();
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: `reminder-${reminder.id}`,
    content: { title: 'UnoRep', body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: reminder.hour, minute: reminder.minute },
  });
}
