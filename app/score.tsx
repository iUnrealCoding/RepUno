import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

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
  const load = useCallback(() => {
    setError(null);
    void loadScore(profile?.kcalTarget ?? 0)
      .then(async ({ score, stats, already }) => {
        const fresh = newlyEarned(stats, already);
        if (fresh.length > 0) await unlockBadges(fresh.map((badge) => badge.id));
        setParts(score);
        setOwned([...(fresh.map((badge) => badge.id)), ...already]);
        setLoading(false);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [language, profile?.kcalTarget, t]);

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
        <HeroBanner kicker="UnoRep" title={t('scoreTitle')} detail={t('scoreLead')} />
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
        {parts ? (
          <Glass style={{ gap: 8 }}>
            <AppText variant="kicker" tone="secondary">{t('scoreTitle')}</AppText>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)' }}>
              <View style={{ width: `${parts.total}%`, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />
            </View>
          </Glass>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {BADGES.filter((badge, index, list) => list.findIndex((item) => item.nameEn === badge.nameEn) === index).map((badge) => {
            const on = owned.includes(badge.id);
            const name = language === 'de' ? badge.nameDe : badge.nameEn;
            return (
              <PressableScale key={`${badge.id}-${name}`} haptic="selection" onPress={() => setCelebrate(name)} style={{ width: '30%' }}>
                <Glass style={{ alignItems: 'center', gap: 6, opacity: on ? 1 : 0.4, borderColor: on ? colors.accent : undefined }}>
                  <AppText variant="title2">{on ? '🏅' : '○'}</AppText>
                  <AppText variant="caption2" style={{ textAlign: 'center' }}>{name}</AppText>
                </Glass>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
      {celebrate ? (
        <PressableScale haptic="none" onPress={() => setCelebrate(null)} style={overlay}>
          <Glass style={{ alignItems: 'center', gap: space.sm }}>
            <AppText variant="title1">🏅</AppText>
            <AppText variant="title2">{celebrate}</AppText>
            <AppText variant="footnote" tone="secondary">{t('badgeUnlocked')}</AppText>
          </Glass>
        </PressableScale>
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
