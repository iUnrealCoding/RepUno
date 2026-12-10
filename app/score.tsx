import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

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
  }, [profile?.kcalTarget, t]);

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
              <View style={{ width: `${parts.total}%`, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
            </View>
          </Glass>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {BADGES.filter((badge, index, list) => list.findIndex((item) => item.nameEn === badge.nameEn) === index).map((badge) => {
            const on = owned.includes(badge.id);
            const name = language === 'de' ? badge.nameDe : badge.nameEn;
            return (
              <PressableScale key={`${badge.id}-${name}`} haptic="selection" accessibilityLabel={name} onPress={() => setCelebrate(name)} style={{ width: '47%' }}>
                <Glass style={{ alignItems: 'center', gap: 6, minHeight: 132, opacity: on ? 1 : 0.55 }}>
                  <Medal earned={on} seed={badge.id} />
                  <AppText variant="caption1" style={{ textAlign: 'center' }}>{name}</AppText>
                  <AppText variant="caption2" tone="tertiary" style={{ textAlign: 'center' }}>{requirement(badge.id, language)}</AppText>
                </Glass>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
      {celebrate ? (
        <PressableScale haptic="none" onPress={() => setCelebrate(null)} style={overlay}>
          <Glass style={{ alignItems: 'center', gap: space.sm }}>
            <Medal earned seed="celebrate" />
            <AppText variant="title2">{celebrate}</AppText>
            <AppText variant="footnote" tone="secondary">{t('badgeUnlocked')}</AppText>
          </Glass>
        </PressableScale>
      ) : null}
    </>
  );
}

function Medal({ earned, seed }: { earned: boolean; seed: string }) {
  const id = `medal-${seed}`;
  const tone = seed.length % 3;
  const top = !earned ? '#3A3A3C' : tone === 0 ? '#F6E27A' : tone === 1 ? '#F5F5F7' : '#E7B48A';
  const bottom = !earned ? '#1C1C1E' : tone === 0 ? '#A67C2D' : tone === 1 ? '#8E8E93' : '#8C5A3C';
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Path d="M16 4h6l2 10h-10z" fill={`url(#${id})`} />
      <Path d="M26 4h6l-2 10h-6z" fill={`url(#${id})`} opacity={0.85} />
      <Circle cx="24" cy="30" r="12" fill={`url(#${id})`} />
      <Circle cx="24" cy="30" r="6" fill="none" stroke="#000" strokeWidth={1.2} opacity={0.35} />
    </Svg>
  );
}

function requirement(id: string, language: 'en' | 'de'): string {
  const copy: Record<string, [string, string]> = {
    first_workout: ['1 session', '1 Einheit'],
    ten_workouts: ['10 sessions', '10 Einheiten'],
    twenty_five: ['25 sessions', '25 Einheiten'],
    fifty: ['50 sessions', '50 Einheiten'],
    first_pr: ['1 PR', '1 PR'],
    five_prs: ['5 PRs', '5 PRs'],
    streak_3: ['3 days', '3 Tage'],
    streak_7: ['7 days', '7 Tage'],
    streak_14: ['14 days', '14 Tage'],
    streak_30: ['30 days', '30 Tage'],
    weigh_in: ['1 weigh-in', '1 Wiegen'],
    five_weigh: ['5 weigh-ins', '5 Wiegungen'],
    photo: ['1 photo', '1 Foto'],
    checkin: ['1 check-in', '1 Check-in'],
    seven_checkins: ['7 check-ins', '7 Check-ins'],
    log_7: ['7 food days', '7 Esstage'],
    target_3: ['3 days on target', '3 Tage im Ziel'],
    target_7: ['7 days on target', '7 Tage im Ziel'],
    volume_10k: ['10,000 kg', '10.000 kg'],
    volume_50k: ['50,000 kg', '50.000 kg'],
    three_muscles: ['3 muscles', '3 Muskeln'],
    routine: ['1 routine', '1 Plan'],
    custom: ['1 custom exercise', '1 eigene Übung'],
    tape: ['1 measurement', '1 Maß'],
    ready_80: ['Readiness 80', 'Bereitschaft 80'],
    sets_100: ['100 sets', '100 Sätze'],
    sets_500: ['500 sets', '500 Sätze'],
    comeback: ['Train after a week off', 'Training nach einer Woche'],
    workouts_5: ['5 sessions', '5 Einheiten'],
    photos_4: ['4 photos', '4 Fotos'],
  };
  const pair = copy[id] ?? ['Keep going', 'Weiter'];
  return language === 'de' ? pair[1] : pair[0];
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
