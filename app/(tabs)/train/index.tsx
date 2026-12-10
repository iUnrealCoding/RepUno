import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { activeWorkout, listRoutines, startWorkout, type Routine } from '@/db/train';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { MeshBackdrop } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { PressableScale } from '@/ui/pressable';
import { EmptyState, ListRow } from '@/ui/system';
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
        <MeshBackdrop>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <MuscleMap muscle="chest" />
          <View style={{ flex: 1, gap: space.sm }}>
            <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{t('train')}</AppText>
            <AppText variant="title2" style={{ color: '#FFFFFF' }}>{t('programs')}</AppText>
            <Button
              label={activeId ? t('resumeWorkout') : t('startEmpty')}
              onPress={() => {
                void startWorkout(null).then(openWorkout);
              }}
            />
          </View>
          </View>
        </MeshBackdrop>
        <Glass padded={false}>
          <ListRow label={t('programs')} onPress={() => router.push('/programs')} />
          <ListRow label={t('library')} onPress={() => router.push('/library')} />
          <ListRow label={t('history')} onPress={() => router.push('/workout-history')} />
        </Glass>
        <View style={{ gap: space.sm }}>
          <AppText variant="footnote" tone="secondary">
            {t('routines')}
          </AppText>
          <Glass>
            {routines.length === 0 ? <EmptyState title={t('routines')} body={t('dashNoWorkout')} /> : null}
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

