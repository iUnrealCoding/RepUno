import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';

import { listFinishedWorkouts } from '@/db/train';
import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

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
        ListHeaderComponent={
          <View style={{ marginBottom: space.md }}>
            <HeroBanner kicker={`◷  ${t('train')}`} title={t('history')} detail={t('volume')} />
          </View>
        }
        ListEmptyComponent={<AppText variant="body" tone="secondary">{t('noHistory')}</AppText>}
        renderItem={({ item }) => (
          <PressableScale
            feedback="row"
            haptic="selection"
            onPress={() => router.push({ pathname: '/workout-detail', params: { id: String(item.id) } })}
          >
            <Glass>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <AppText variant="caption2" tone="onAccent">{new Date(item.finishedAt ?? item.startedAt).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-GB', { day: '2-digit' })}</AppText>
                  <AppText variant="caption2" tone="onAccent">{new Date(item.finishedAt ?? item.startedAt).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-GB', { month: 'short' })}</AppText>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <AppText variant="headline">{item.name ?? t('train')}</AppText>
                  <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(146,232,42,0.16)' }}>
                    <AppText variant="caption1" tone="exercise">{Math.round(item.volume)} {t('kgLabel')}</AppText>
                  </View>
                </View>
              </View>
            </Glass>
          </PressableScale>
        )}
      />
    </>
  );
}
