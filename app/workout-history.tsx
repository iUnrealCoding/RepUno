import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';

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
      <FlatList
        data={rows}
        keyExtractor={(row) => String(row.id)}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl }}
        ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
        ListEmptyComponent={<AppText variant="body" tone="secondary">{t('noHistory')}</AppText>}
        renderItem={({ item }) => (
          <PressableScale
            feedback="row"
            haptic="selection"
            onPress={() => router.push({ pathname: '/workout-detail', params: { id: String(item.id) } })}
          >
            <Glass>
              <AppText variant="headline">{new Date(item.finishedAt ?? item.startedAt).toLocaleString(language === 'de' ? 'de-DE' : 'en-GB')}</AppText>
              <AppText variant="footnote" tone="secondary">
                {Math.round(item.volume)} {t('kgLabel')} · {item.exercises}
              </AppText>
            </Glass>
          </PressableScale>
        )}
      />
    </>
  );
}
