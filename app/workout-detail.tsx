import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { getWorkout, listCustomExercises, setsForWorkout, workoutPrs, type CustomExercise, type TrainSet, type TrainWorkout } from '@/db/train';
import { exerciseTitle } from '@/features/train/catalog';
import { volumeKg } from '@/features/train/e1rm';
import { useApp } from '@/features/state';
import { formatNumber } from '@/features/units/convert';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, language } = useApp();
  const [workout, setWorkout] = useState<TrainWorkout | null>(null);
  const [sets, setSets] = useState<TrainSet[]>([]);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [prs, setPrs] = useState<{ exerciseKey: string; e1rm: number }[]>([]);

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

  return (
    <>
      <Stack.Title large>{t('history')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <HeroBanner kicker={t('train')} title={t('history')} detail={t('benchRow')} />
        <Glass>
          <AppText variant="title2">{formatNumber(volume, 0, language)}</AppText>
          <AppText variant="footnote" tone="secondary">
            {t('volume')} · {t('kgLabel')}
          </AppText>
          <AppText variant="title3">{clock(duration)}</AppText>
          <AppText variant="footnote" tone="secondary">
            {t('duration')}
          </AppText>
        </Glass>
        <Glass>
          <AppText variant="footnote" tone="secondary">
            {t('prs')}
          </AppText>
          {prs.length === 0 ? (
            <AppText variant="body" tone="tertiary">
              {t('noPrs')}
            </AppText>
          ) : (
            prs.map((pr) => (
              <AppText key={pr.exerciseKey} variant="body">
                {exerciseTitle(pr.exerciseKey, custom, language)} · {formatNumber(pr.e1rm, 1, language)}
              </AppText>
            ))
          )}
        </Glass>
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
