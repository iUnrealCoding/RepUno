import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { listReminders, saveReminder, type Reminder } from '@/features/profile/reminders';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { InfoDisclosure } from '@/ui/brand';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function RemindersScreen() {
  const { t } = useApp();
  const [rows, setRows] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    void listReminders()
      .then((items) => {
        setRows(items);
        setLoading(false);
        setError(null);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const copy: Record<Reminder['id'], string> = {
    workout: t('remindWorkout'),
    meals: t('remindMeals'),
    weighin: t('remindWeigh'),
  };

  return (
    <>
      <Stack.Screen options={{ headerLargeTitle: false, title: '' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="largeTitle">{t('reminders')}</AppText>
        <AppText variant="footnote" tone="secondary">{t('remindShort')}</AppText>
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        <Glass style={{ gap: 0 }} padded={false}>
        {rows.map((row, index) => (
          <View key={row.id} style={{ gap: space.sm, padding: space.lg, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.hairline }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="body">{copy[row.id]}</AppText>
              <PressableScale
                haptic="selection"
                accessibilityLabel={row.enabled ? t('on') : t('off')}
                onPress={() => {
                  const next = { ...row, enabled: !row.enabled };
                  setRows((items) => items.map((item) => (item.id === row.id ? next : item)));
                  void saveReminder(next, copy[row.id]);
                }}
              >
                <View style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: row.enabled ? '#FFFFFF' : colors.surfaceElevated, justifyContent: 'center', paddingHorizontal: 3 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: row.enabled ? '#000000' : '#FFFFFF', alignSelf: row.enabled ? 'flex-end' : 'flex-start' }} />
                </View>
              </PressableScale>
            </View>
            <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 20, backgroundColor: colors.surface }}>
              <PressableScale haptic="selection" accessibilityLabel="−" onPress={() => shift(row, 0, -15, setRows, copy[row.id])} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                <AppText variant="title3">−</AppText>
              </PressableScale>
              <AppText variant="title2">{String(row.hour).padStart(2, '0')}:{String(row.minute).padStart(2, '0')}</AppText>
              <PressableScale haptic="selection" accessibilityLabel="+" onPress={() => shift(row, 0, 15, setRows, copy[row.id])} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                <AppText variant="title3">+</AppText>
              </PressableScale>
            </View>
          </View>
        ))}
        </Glass>
        <InfoDisclosure label={t('about')} body={t('remindNote')} />
      </ScrollView>
    </>
  );
}

function shift(row: Reminder, hours: number, minutes: number, setRows: (value: Reminder[] | ((rows: Reminder[]) => Reminder[])) => void, body: string) {
  const total = (row.hour * 60 + row.minute + hours * 60 + minutes + 24 * 60) % (24 * 60);
  const next = { ...row, hour: Math.floor(total / 60), minute: total % 60 };
  setRows((items) => items.map((item) => (item.id === row.id ? next : item)));
  void saveReminder(next, body);
}

