import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { getCheckIn } from '@/db/checkin';
import { activeWorkout, listFinishedWorkouts, listRoutines, type Routine } from '@/db/train';
import { listEntries } from '@/db/user';
import { addDays, todayISO } from '@/features/dates';
import { currentStreak, daysBetween } from '@/features/home/summary';
import { readinessScore } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { formatEnergy } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { ActivityRings } from '@/ui/glow-ring';
import { MeshBackdrop } from '@/ui/hero';
import { PressableScale } from '@/ui/pressable';
import { EmptyState, ListRow, MetricTile, Skeleton } from '@/ui/system';
import { AppText } from '@/ui/text';
import { rings, space } from '@/ui/theme';

type Dash = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  workoutTitle: string | null;
  resumeId: number | null;
  streak: number;
  weekWorkouts: number;
  weekDaysLogged: number;
  logged: boolean[];
  routineName: string | null;
  readiness: number | null;
};

export default function HomeScreen() {
  const { t, language, profile } = useApp();
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    void loadDash()
      .then((dash) => {
        setData(dash);
        setLoading(false);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const target = profile?.kcalTarget ?? 0;
  const remaining = target - (data?.kcal ?? 0);

  return (
    <>
      <Stack.Title large>{t('home')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={loading && data != null} onRefresh={load} tintColor={rings.calories} />}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        {loading && !data ? <Skeleton height={280} /> : null}
        {error ? <EmptyState title={t('couldNotOpen')} body={error} action={t('retry')} onAction={load} /> : null}
        {data ? (
          <Animated.View entering={FadeIn.duration(280)} style={{ gap: space.lg }}>
            <MeshBackdrop>
              <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{t('today')}</AppText>
              <View style={{ alignItems: 'center' }}>
                <ActivityRings
                  size={240}
                  tracks={[
                    { progress: target > 0 ? data.kcal / target : 0, color: rings.calories, label: t('calories') },
                    { progress: (profile?.proteinG ?? 0) > 0 ? data.protein / (profile?.proteinG ?? 1) : 0, color: rings.protein, label: t('protein') },
                    { progress: (profile?.carbsG ?? 0) > 0 ? data.carbs / (profile?.carbsG ?? 1) : 0, color: rings.carbs, label: t('carbs') },
                  ]}
                >
                  <AppText variant="metric" style={{ color: '#FFFFFF' }}>{formatEnergy(Math.abs(remaining), profile?.unitEnergy ?? 'kcal', language)}</AppText>
                  <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{remaining < 0 ? t('over') : t('remaining')}</AppText>
                </ActivityRings>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {data.logged.map((on, day) => (
                  <View key={day} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: on ? rings.calories : 'rgba(255,255,255,0.12)' }} />
                ))}
              </View>
            </MeshBackdrop>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <MetricTile label={t('dashStreak')} value={String(data.streak)} />
              <MetricTile label={t('protein')} value={String(Math.round(data.protein))} />
              <PressableScale haptic="selection" onPress={() => router.push('/recover')} style={{ flex: 1 }}>
                <MetricTile label={t('dashReadiness')} value={data.readiness == null ? '—' : String(data.readiness)} />
              </PressableScale>
            </View>
            <Glass glow={rings.carbs} style={{ gap: space.sm }}>
              <AppText variant="kicker" tone="secondary">{t('train')}</AppText>
              <AppText variant="title2">{data.resumeId ? t('resumeWorkout') : data.workoutTitle ?? data.routineName ?? t('dashNoWorkout')}</AppText>
              <AppText variant="footnote" tone="secondary">{data.weekWorkouts} {t('train')} · {data.weekDaysLogged}/7 {t('nutrition')}</AppText>
              <Button label={data.resumeId ? t('resumeWorkout') : t('startEmpty')} onPress={() => router.push('/(tabs)/train')} />
            </Glass>
            <Glass padded={false}>
              <ListRow label={t('dashLogFood')} onPress={() => router.push('/(tabs)/nutrition')} />
              <ListRow label={t('dashStartTrain')} onPress={() => router.push('/(tabs)/train')} />
              <ListRow label={t('dashWeighIn')} onPress={() => router.push('/(tabs)/progress')} />
              <ListRow label={t('scoreTitle')} onPress={() => router.push('/score')} />
              <ListRow label={t('academy')} onPress={() => router.push('/academy')} />
            </Glass>
          </Animated.View>
        ) : null}
      </ScrollView>
    </>
  );
}

async function loadDash(): Promise<Dash> {
  const today = todayISO();
  const week = daysBetween(addDays(today, -6), today);
  const [active, finished, routines, checkin, ...days] = await Promise.all([
    activeWorkout(),
    listFinishedWorkouts(),
    listRoutines(),
    getCheckIn(today),
    ...week.map((date) => listEntries(date)),
  ]);
  const todayEntries = days[days.length - 1] ?? [];
  const sum = (key: 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g', entries = todayEntries) =>
    entries.reduce((total, entry) => total + (entry.values[key] ?? 0), 0);
  const activeDates = week.filter((date, index) => (days[index]?.length ?? 0) > 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const weekWorkouts = finished.filter((row) => (row.finishedAt ?? 0) >= weekStart.getTime()).length;
  const todayWorkout = finished.find((row) => new Date(row.finishedAt ?? 0).toDateString() === new Date().toDateString());
  const routine = (routines as Routine[])[0];
  return {
    kcal: sum('kcal'),
    protein: sum('protein_g'),
    carbs: sum('carbs_g'),
    fat: sum('fat_g'),
    workoutTitle: todayWorkout ? `${Math.round(todayWorkout.volume)} kg` : null,
    resumeId: active?.id ?? null,
    streak: currentStreak(activeDates, today),
    weekWorkouts,
    weekDaysLogged: activeDates.length,
    logged: week.map((_date, index) => (days[index]?.length ?? 0) > 0),
    routineName: routine?.name ?? null,
    readiness: checkin
      ? readinessScore({
          sleepHours: checkin.sleepHours,
          sleepQuality: checkin.sleepQuality,
          stress: checkin.stress,
          energy: checkin.energy,
          soreness: checkin.soreness,
        })
      : null,
  };
}
