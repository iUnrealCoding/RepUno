import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getWorkout, listCustomExercises, setsForWorkout, workoutPrs, type CustomExercise, type TrainSet, type TrainWorkout } from '@/db/train';
import { catalogById, exerciseTitle } from '@/features/train/catalog';
import { volumeKg } from '@/features/train/e1rm';
import { useApp } from '@/features/state';
import { formatNumber } from '@/features/units/convert';
import { Burst } from '@/ui/brand';
import { CountUp } from '@/ui/count-up';
import { Glass } from '@/ui/glass';
import { MeshBackdrop } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, language } = useApp();
  const [workout, setWorkout] = useState<TrainWorkout | null>(null);
  const [sets, setSets] = useState<TrainSet[]>([]);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [prs, setPrs] = useState<{ exerciseKey: string; e1rm: number; delta: number | null }[]>([]);

  useEffect(() => {
    const workoutId = Number(id);
    void Promise.all([getWorkout(workoutId), setsForWorkout(workoutId), listCustomExercises(), workoutPrs(workoutId)]).then(
      ([item, logged, customs, records]) => {
        setWorkout(item);
        setSets(logged);
        setCustom(customs);
        setPrs(records);
      },
    );
  }, [id]);

  if (!workout) return null;
  const volume = sets.reduce((total, set) => total + volumeKg(set.weightKg, set.reps, set.warmup), 0);
  const duration = workout.finishedAt == null ? 0 : workout.finishedAt - workout.startedAt;
  const keys = [...new Set(sets.map((set) => set.exerciseKey))];
  const heat: Record<string, number> = {};
  for (const key of keys) {
    const muscle = catalogById(key)?.muscle;
    if (muscle) heat[muscle] = 0.9;
  }
  const when = new Date(workout.finishedAt ?? workout.startedAt).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short' });

  return (
    <>
      <Stack.Title large>{workout.name ?? t('history')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <MeshBackdrop>
          <Burst />
          <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{when}</AppText>
          <AppText variant="largeTitle" style={{ color: '#FFFFFF' }}>{t('greatSession')}</AppText>
          <AppText variant="title3" style={{ color: '#FFFFFF' }}>{workout.name ?? t('train')}</AppText>
        </MeshBackdrop>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Glass style={{ flex: 1 }}>
            <AppText variant="caption2" tone="tertiary">{t('volume')}</AppText>
            <CountUp value={volume} language={language} variant="title2" />
            <AppText variant="caption1" tone="secondary">{t('kgLabel')}</AppText>
          </Glass>
          <Glass style={{ flex: 1 }}>
            <AppText variant="caption2" tone="tertiary">{t('set')}</AppText>
            <AppText variant="title2">{sets.length}</AppText>
          </Glass>
          <Glass style={{ flex: 1 }}>
            <AppText variant="caption2" tone="tertiary">{t('duration')}</AppText>
            <AppText variant="title2">{clock(duration)}</AppText>
          </Glass>
        </View>
        <Glass>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="headline">{t('train')}</AppText>
              <AppText variant="footnote" tone="secondary">{keys.map((key) => exerciseTitle(key, custom, language)).join(' · ')}</AppText>
            </View>
            <MuscleMap mini heat={heat} />
          </View>
        </Glass>
        <View style={{ gap: 8 }}>
          <AppText variant="headline">{t('prs')}</AppText>
          {prs.length === 0 ? (
            <AppText variant="body" tone="tertiary">{t('noPrs')}</AppText>
          ) : (
            prs.map((pr) => (
              <Glass key={pr.exerciseKey}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <AppText variant="title2">🏆</AppText>
                  <View style={{ flex: 1 }}>
                    <AppText variant="headline">{exerciseTitle(pr.exerciseKey, custom, language)}</AppText>
                    <AppText variant="footnote" tone="secondary">{formatNumber(pr.e1rm, 1, language)} kg</AppText>
                  </View>
                  <AppText variant="title3" tone="exercise">{pr.delta == null ? t('newPr') : `+${formatNumber(pr.delta, 1, language)}`}</AppText>
                </View>
              </Glass>
            ))
          )}
        </View>
        {keys.map((key) => (
          <Glass key={key}>
            <AppText variant="headline">{exerciseTitle(key, custom, language)}</AppText>
            {sets
              .filter((set) => set.exerciseKey === key)
              .map((set) => (
                <AppText key={set.id} variant="body" tone="secondary">
                  {set.warmup ? 'W ' : ''}
                  {set.weightKg ?? 0}×{set.reps ?? 0}
                  {set.rpe != null ? `  RPE ${set.rpe}` : ''}
                </AppText>
              ))}
          </Glass>
        ))}
      </ScrollView>
    </>
  );
}

function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
