import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { activeWorkout, listRoutines, startWorkout, type Routine } from '@/db/train';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function TrainScreen() {
  const { t } = useApp();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void Promise.all([activeWorkout(), listRoutines()]).then(([workout, rows]) => {
        if (cancelled) return;
        setActiveId(workout?.id ?? null);
        setRoutines(rows);
      });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  function openWorkout(id: number) {
    router.push({ pathname: '/workout', params: { id: String(id) } });
  }

  return (
    <>
      <Stack.Title large>{t('train')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <Button
          label={activeId ? t('resumeWorkout') : t('startEmpty')}
          onPress={() => {
            void startWorkout(null).then(openWorkout);
          }}
        />
        <Glass>
          <Row label={t('programs')} onPress={() => router.push('/programs')} />
          <Row label={t('library')} onPress={() => router.push('/library')} />
          <Row label={t('history')} onPress={() => router.push('/workout-history')} />
        </Glass>
        <View style={{ gap: space.sm }}>
          <AppText variant="footnote" tone="secondary">
            {t('routines')}
          </AppText>
          <Glass>
            {routines.map((routine) => (
              <View key={routine.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <PressableScale
                  feedback="row"
                  haptic="selection"
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/routine', params: { id: String(routine.id) } })}
                >
                  <AppText variant="body">{routine.name}</AppText>
                </PressableScale>
                <PressableScale
                  haptic="light"
                  onPress={() => {
                    void startWorkout(routine.id).then(openWorkout);
                  }}
                >
                  <AppText variant="body" tone="accent">
                    {t('startRoutine')}
                  </AppText>
                </PressableScale>
              </View>
            ))}
            <PressableScale haptic="selection" onPress={() => router.push('/routine')}>
              <AppText variant="body" tone="accent">
                {t('saveRoutine')}
              </AppText>
            </PressableScale>
          </Glass>
        </View>
      </ScrollView>
    </>
  );
}

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 6 }}>
      <AppText variant="body">{label}</AppText>
    </PressableScale>
  );
}
