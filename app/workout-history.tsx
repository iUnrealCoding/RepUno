import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';

import { listFinishedWorkouts } from '@/db/train';
import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function WorkoutHistoryScreen() {
  const { t, language } = useApp();
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listFinishedWorkouts>>>([]);

  useFocusEffect(
    useCallback(() => {
      void listFinishedWorkouts().then(setRows);
    }, []),
  );

  return (
    <>
      <Stack.Title large>{t('history')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        {rows.length === 0 ? (
          <AppText variant="body" tone="secondary">
            {t('noHistory')}
          </AppText>
        ) : null}
        {rows.map((row) => (
          <PressableScale
            key={row.id}
            feedback="row"
            haptic="selection"
            onPress={() => router.push({ pathname: '/workout-detail', params: { id: String(row.id) } })}
          >
            <Glass>
              <AppText variant="headline">{new Date(row.finishedAt ?? row.startedAt).toLocaleString(language === 'de' ? 'de-DE' : 'en-GB')}</AppText>
              <AppText variant="footnote" tone="secondary">
                {Math.round(row.volume)} {t('kgLabel')} · {row.exercises}
              </AppText>
            </Glass>
          </PressableScale>
        ))}
      </ScrollView>
    </>
  );
}
