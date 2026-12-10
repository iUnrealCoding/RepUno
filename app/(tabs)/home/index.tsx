import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { getCheckIn } from '@/db/checkin';
import { activeWorkout, listFinishedWorkouts, listRoutines, type Routine } from '@/db/train';
import { listEntries } from '@/db/user';
import { addDays, todayISO } from '@/features/dates';
import { currentStreak, daysBetween } from '@/features/home/summary';
import { readinessScore } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { formatEnergy, formatNumber } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, rings, space } from '@/ui/theme';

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
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        {loading && !data ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        {data ? (
          <Animated.View entering={FadeIn.duration(280)} style={{ gap: space.lg }}>
            <Glass style={{ gap: space.sm }}>
              <AppText variant="footnote" tone="secondary">
                {t('today')}
              </AppText>
              <AppText variant="largeTitle">{formatEnergy(Math.abs(remaining), profile?.unitEnergy ?? 'kcal', language)}</AppText>
              <AppText variant="footnote" tone="secondary">
                {remaining < 0 ? t('over') : t('remaining')} · {formatEnergy(data.kcal, profile?.unitEnergy ?? 'kcal', language)} / {formatEnergy(target, profile?.unitEnergy ?? 'kcal', language)}
              </AppText>
              <Macro label={t('protein')} value={data.protein} goal={profile?.proteinG ?? 0} color={rings.protein} language={language} />
              <Macro label={t('carbs')} value={data.carbs} goal={profile?.carbsG ?? 0} color={rings.carbs} language={language} />
              <Macro label={t('fat')} value={data.fat} goal={profile?.fatG ?? 0} color={rings.fat} language={language} />
            </Glass>

            <Glass>
              <AppText variant="footnote" tone="secondary">
                {t('train')}
              </AppText>
              <AppText variant="title3">
                {data.resumeId ? t('resumeWorkout') : data.workoutTitle ?? data.routineName ?? t('dashNoWorkout')}
              </AppText>
              <Button
                label={data.resumeId ? t('resumeWorkout') : t('startEmpty')}
                onPress={() => router.push('/(tabs)/train')}
              />
            </Glass>

            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Glass style={{ flex: 1 }}>
                <AppText variant="footnote" tone="secondary">
                  {t('dashStreak')}
                </AppText>
                <AppText variant="title1">{data.streak}</AppText>
              </Glass>
              <PressableScale haptic="selection" onPress={() => router.push('/recover')} style={{ flex: 1 }}>
                <Glass style={{ flex: 1 }}>
                  <AppText variant="footnote" tone="secondary">
                    {t('dashReadiness')}
                  </AppText>
                  <AppText variant="title1">{data.readiness ?? '—'}</AppText>
                  {data.readiness == null ? (
                    <AppText variant="caption1" tone="tertiary">
                      {t('dashNoCheckin')}
                    </AppText>
                  ) : null}
                </Glass>
              </PressableScale>
            </View>

            <Glass>
              <AppText variant="footnote" tone="secondary">
                {t('dashWeek')}
              </AppText>
              <AppText variant="body">
                {data.weekWorkouts} {t('train')} · {data.weekDaysLogged}/7 {t('nutrition')}
              </AppText>
            </Glass>

            <Glass>
              <Action label={t('dashLogFood')} onPress={() => router.push('/(tabs)/nutrition')} />
              <Action label={t('dashStartTrain')} onPress={() => router.push('/(tabs)/train')} />
              <Action label={t('dashWeighIn')} onPress={() => router.push('/(tabs)/progress')} />
              <Action label={t('scoreTitle')} onPress={() => router.push('/score')} />
              <Action label={t('academy')} onPress={() => router.push('/academy')} />
            </Glass>
          </Animated.View>
        ) : null}
      </ScrollView>
    </>
  );
}

function Macro({
  label,
  value,
  goal,
  color,
  language,
}: {
  label: string;
  value: number;
  goal: number;
  color: string;
  language: 'en' | 'de';
}) {
  const width = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="footnote">{label}</AppText>
        <AppText variant="footnote" tone="secondary">
          {formatNumber(value, 0, language)} / {formatNumber(goal, 0, language)} g
        </AppText>
      </View>
      <View style={{ height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)' }}>
        <View style={{ width: `${width * 100}%`, height: 6, borderRadius: 99, backgroundColor: color }} />
      </View>
    </View>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 8 }}>
      <AppText variant="body" tone="accent">
        {label}
      </AppText>
    </PressableScale>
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
