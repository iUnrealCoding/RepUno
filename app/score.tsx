import * as Haptics from 'expo-haptics';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { unlockBadges, unlockedBadges } from '@/db/achievements';
import { listPhotos, listWeights, listMeasurements } from '@/db/body';
import { countCheckIns, getCheckIn } from '@/db/checkin';
import { listCustomExercises, listFinishedWorkouts, listRoutines, setsForWorkout } from '@/db/train';
import { listEntries } from '@/db/user';
import { bestEstimates, nutritionAdherence } from '@/features/analytics/compute';
import { addDays, todayISO } from '@/features/dates';
import { currentStreak, daysBetween } from '@/features/home/summary';
import { readinessScore } from '@/features/recover/score';
import { BADGES, newlyEarned, unoRepScore, type BadgeStats } from '@/features/score/formula';
import { useApp } from '@/features/state';
import { catalogById } from '@/features/train/catalog';
import { volumeKg } from '@/features/train/e1rm';
import { Button } from '@/ui/button';
import { HeroBanner } from '@/ui/hero';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function ScoreScreen() {
  const { t, language, profile } = useApp();
  const [parts, setParts] = useState<ReturnType<typeof unoRepScore> | null>(null);
  const [owned, setOwned] = useState<string[]>([]);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scale = useSharedValue(0.86);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const load = useCallback(() => {
    setError(null);
    void loadScore(profile?.kcalTarget ?? 0)
      .then(async ({ score, stats, already }) => {
        const fresh = newlyEarned(stats, already);
        if (fresh.length > 0) {
          await unlockBadges(fresh.map((badge) => badge.id));
          setCelebrate(language === 'de' ? fresh[0]?.nameDe ?? null : fresh[0]?.nameEn ?? null);
          scale.set(withSpring(1, { damping: 12, stiffness: 140 }));
          if (process.env.EXPO_OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        setParts(score);
        setOwned([...(fresh.map((badge) => badge.id)), ...already]);
        setLoading(false);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [language, profile?.kcalTarget, scale, t]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  return (
    <>
      <Stack.Title large>{t('scoreTitle')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}>
        <HeroBanner kicker="UnoRep" title={t('scoreTitle')} detail={t('insightReady')} />
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        {parts ? (
          <Glass>
            <AppText variant="largeTitle">{parts.total}</AppText>
            <AppText variant="footnote" tone="secondary">
              {t('scoreTrain')} {parts.training}/40 · {t('scoreFood')} {parts.nutrition}/35 · {t('scoreRecover')} {parts.recovery}/25
            </AppText>
          </Glass>
        ) : null}
        <Glass style={{ gap: 8 }}>
          {BADGES.map((badge) => {
            const on = owned.includes(badge.id);
            return (
              <AppText key={badge.id} variant="body" tone={on ? 'primary' : 'tertiary'}>
                {on ? '● ' : '○ '}
                {language === 'de' ? badge.nameDe : badge.nameEn}
              </AppText>
            );
          })}
        </Glass>
      </ScrollView>
      {celebrate ? (
        <Animated.View entering={FadeIn.duration(200)} style={overlay}>
          <Animated.View style={pop}>
            <Glass style={{ alignItems: 'center', gap: space.sm }}>
              <AppText variant="footnote" tone="secondary">
                {t('badgeUnlocked')}
              </AppText>
              <AppText variant="title1">{celebrate}</AppText>
              <PressableScale haptic="light" onPress={() => setCelebrate(null)}>
                <AppText variant="body" tone="accent">
                  {t('close')}
                </AppText>
              </PressableScale>
            </Glass>
          </Animated.View>
        </Animated.View>
      ) : null}
    </>
  );
}

async function loadScore(target: number): Promise<{ score: ReturnType<typeof unoRepScore>; stats: BadgeStats; already: string[] }> {
  const today = todayISO();
  const days = daysBetween(addDays(today, -6), today);
  const [finished, weights, photos, measures, routines, custom, already, checkinCount, ...entries] = await Promise.all([
    listFinishedWorkouts(),
    listWeights(),
    listPhotos(),
    listMeasurements(),
    listRoutines(),
    listCustomExercises(),
    unlockedBadges(),
    countCheckIns(),
    ...days.map((date) => listEntries(date)),
  ]);
  const checkin = await getCheckIn(today);
  const kcal = entries.map((rows) => rows.reduce((sum, entry) => sum + (entry.values.kcal ?? 0), 0));
  const adherence = nutritionAdherence(kcal, target);
  const weekWorkouts = finished.filter((row) => (row.finishedAt ?? 0) >= Date.now() - 7 * 86_400_000);
  const readiness = checkin
    ? readinessScore({
        sleepHours: checkin.sleepHours,
        sleepQuality: checkin.sleepQuality,
        stress: checkin.stress,
        energy: checkin.energy,
        soreness: checkin.soreness,
      })
    : null;
  let volume = 0;
  let sets = 0;
  let prs = 0;
  const muscles = new Set<string>();
  const best = new Map<string, number>();
  const ordered = [...finished].sort((a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0));
  let comeback = false;
  let previous: number | null = null;
  for (const workout of ordered) {
    if (previous != null && (workout.finishedAt ?? 0) - previous >= 7 * 86_400_000) comeback = true;
    previous = workout.finishedAt;
    const logged = await setsForWorkout(workout.id);
    sets += logged.length;
    for (const set of logged) {
      volume += volumeKg(set.weightKg, set.reps, set.warmup);
      if ((workout.finishedAt ?? 0) >= Date.now() - 7 * 86_400_000) {
        const muscle = catalogById(set.exerciseKey)?.muscle;
        if (muscle) muscles.add(muscle);
      }
      const estimate = bestEstimates([set]);
      if (estimate == null) continue;
      const prior = best.get(set.exerciseKey) ?? 0;
      if (estimate > prior + 0.05) {
        if (prior > 0) prs += 1;
        best.set(set.exerciseKey, estimate);
      }
    }
  }
  const activeDates = days.filter((date, index) => (entries[index]?.length ?? 0) > 0);
  const stats: BadgeStats = {
    workouts: finished.length,
    prs,
    streak: currentStreak(activeDates, today),
    weighIns: weights.length,
    photos: photos.length,
    checkins: checkinCount,
    daysLogged: activeDates.length,
    onTargetDays: kcal.filter((value) => target > 0 && value > 0 && Math.abs(value - target) / target <= 0.1).length,
    volume,
    musclesThisWeek: muscles.size,
    routines: routines.length,
    customExercises: custom.length,
    measurements: measures.length,
    bestReadiness: readiness ?? 0,
    sets,
    comeback,
  };
  return {
    score: unoRepScore({ workoutsLast7: weekWorkouts.length, adherence, readiness }),
    stats,
    already,
  };
}

const overlay = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: 'rgba(0,0,0,0.72)',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  padding: 24,
};
