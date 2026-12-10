import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { activeWorkout, listFinishedWorkouts, listRoutines, startWorkout, type Routine } from '@/db/train';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { DisplayHeader, MeshBackdrop } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { PressableScale } from '@/ui/pressable';
import { EmptyState } from '@/ui/system';
import { AppText } from '@/ui/text';
import { space, tabClearance } from '@/ui/theme';

export default function TrainScreen() {
  const { t } = useApp();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [lastVolume, setLastVolume] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void Promise.all([activeWorkout(), listRoutines(), listFinishedWorkouts()]).then(([workout, rows, finished]) => {
        if (cancelled) return;
        setActiveId(workout?.id ?? null);
        setRoutines(rows);
        setLastVolume(finished[0]?.volume ?? 0);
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
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabClearance, gap: space.md }}
      >
        <DisplayHeader title={t('train')} date={t('programs')} />
        <MeshBackdrop>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <MuscleMap mini />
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
        <PressableScale haptic="light" onPress={() => router.push('/programs')}>
          <MeshBackdrop>
            <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>45 min · {t('pushDay')}</AppText>
            <AppText variant="title1" style={{ color: '#FFFFFF' }}>{t('programs')}</AppText>
            <AppText variant="footnote" style={{ color: 'rgba(255,255,255,0.8)' }}>{t('benchRow')}</AppText>
          </MeshBackdrop>
        </PressableScale>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <PressableScale haptic="selection" onPress={() => router.push('/library')} style={{ flex: 1 }}>
            <Glass><AppText variant="headline">{t('library')}</AppText><AppText variant="footnote" tone="secondary">120</AppText></Glass>
          </PressableScale>
          <PressableScale haptic="selection" onPress={() => router.push('/workout-history')} style={{ flex: 1 }}>
            <Glass><AppText variant="headline">{t('history')}</AppText><AppText variant="footnote" tone="secondary">{Math.round(lastVolume)} {t('kgLabel')}</AppText></Glass>
          </PressableScale>
        </View>
        <Glass style={{ gap: 6 }}>
          <AppText variant="kicker" tone="secondary">{t('dashWeek')}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 48 }}>
            {[12, 28, 18, 40, 22, 8, 30].map((value, index) => (
              <View key={index} style={{ flex: 1, height: value, borderRadius: 4, backgroundColor: '#FA114F' }} />
            ))}
          </View>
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

