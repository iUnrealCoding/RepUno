import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { listReminders, saveReminder, type Reminder } from '@/features/profile/reminders';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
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
      <Stack.Title large>{t('reminders')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        {rows.map((row) => (
          <Glass key={row.id} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="headline">{copy[row.id]}</AppText>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  const next = { ...row, enabled: !row.enabled };
                  setRows((items) => items.map((item) => (item.id === row.id ? next : item)));
                  void saveReminder(next, copy[row.id]);
                }}
              >
                <AppText variant="body" tone={row.enabled ? 'accent' : 'tertiary'}>
                  {row.enabled ? t('on') : t('off')}
                </AppText>
              </PressableScale>
            </View>
            <AppText variant="title3">
              {String(row.hour).padStart(2, '0')}:{String(row.minute).padStart(2, '0')}
            </AppText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Step label="+1 h" onPress={() => shift(row, 1, 0, setRows, copy[row.id])} />
              <Step label="−1 h" onPress={() => shift(row, -1, 0, setRows, copy[row.id])} />
              <Step label="+15" onPress={() => shift(row, 0, 15, setRows, copy[row.id])} />
            </View>
          </Glass>
        ))}
        <AppText variant="caption1" tone="tertiary">
          {t('remindNote')}
        </AppText>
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

function Step({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} style={{ flex: 1 }}>
      <View style={{ minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceElevated }}>
        <AppText variant="footnote">{label}</AppText>
      </View>
    </PressableScale>
  );
}
