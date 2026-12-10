import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let pending: string | null = null;

export async function scheduleRestEnd(seconds: number, body: string): Promise<void> {
  await clearRestNotification();
  if (seconds < 1) return;
  const current = await Notifications.getPermissionsAsync();
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return;
  pending = await Notifications.scheduleNotificationAsync({
    content: { title: 'UnoRep', body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.ceil(seconds) },
  });
}

export async function clearRestNotification(): Promise<void> {
  if (!pending) return;
  const id = pending;
  pending = null;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
}
