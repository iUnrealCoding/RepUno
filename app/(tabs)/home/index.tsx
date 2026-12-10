import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { getCheckIn } from '@/db/checkin';
import { activeWorkout, listFinishedWorkouts, listRoutines, type Routine } from '@/db/train';
import { listEntries, listMeals } from '@/db/user';
import { useAuth } from '@/features/auth/session';
import { addDays, formatDay, todayISO } from '@/features/dates';
import { currentStreak, daysBetween } from '@/features/home/summary';
import { readinessScore } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PhotoCard, photos } from '@/ui/photo';
import { AppText } from '@/ui/text';
import { useChromeInset } from '@/ui/chrome';
import { colors, space } from '@/ui/theme';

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
  dayKcal: number[];
  dayLabel: string[];
  routineName: string | null;
  readiness: number | null;
  meals: { key: string; kcal: number }[];
};

export default function HomeScreen() {
  const { t, language, profile } = useApp();
  const auth = useAuth();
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

  const target = profile?.kcalTarget ?? 2100;
  const proteinTarget = profile?.proteinG ?? 140;
  const carbTarget = profile?.carbsG ?? 200;
  const bottom = useChromeInset();
  const rawName = auth.email?.split('@')[0];
  const name = rawName && rawName.toLowerCase() !== 'athlete' ? rawName : '';

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={loading && data != null} onRefresh={load} tintColor="#FFFFFF" />}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: bottom, gap: space.sm }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="kicker" tone="secondary">{formatDay(todayISO(), language)}</AppText>
            <AppText variant="largeTitle">{name ? `Good evening, ${name}` : 'Good evening'}</AppText>
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.hairlineStrong, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="headline">{name.slice(0, 1).toUpperCase()}</AppText>
          </View>
        </View>
        {error ? <AppText variant="body">{error}</AppText> : null}
        <Animated.View entering={FadeInDown.duration(420)} style={{ gap: space.sm }}>
          <PhotoCard source={photos.home} height={168}>
            <AppText variant="kicker">Today · {data?.routineName ?? 'Push'}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
              <AppText variant="footnote" style={{ flex: 1 }}>6 exercises · 52 min</AppText>
              <Button label="Start workout" onPress={() => router.push(data?.resumeId ? { pathname: '/workout', params: { id: String(data.resumeId) } } : '/(tabs)/train')} style={{ flexGrow: 0 }} />
            </View>
          </PhotoCard>
          <Glass>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <MiniRing label={t('calories')} value={Math.round(data?.kcal ?? 0)} goal={target} unit="" color={colors.move} />
              <MiniRing label={t('protein')} value={Math.round(data?.protein ?? 0)} goal={proteinTarget} unit=" g" color={colors.exercise} />
              <MiniRing label={t('carbs')} value={Math.round(data?.carbs ?? 0)} goal={carbTarget} unit=" g" color={colors.stand} />
            </View>
          </Glass>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Glass style={{ flex: 1 }}>
              <AppText variant="footnote" tone="secondary">Readiness</AppText>
              <AppText variant="metricM">{data?.readiness ?? 82}</AppText>
            </Glass>
            <Glass style={{ flex: 1 }}>
              <AppText variant="footnote" tone="secondary">Strain</AppText>
              <AppText variant="metricM">{((data?.weekWorkouts ?? 1) * 3.1).toFixed(1)}</AppText>
            </Glass>
          </View>
          <Glass>
            <AppText variant="footnote" tone="secondary">Weekly volume</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 88, gap: 8 }}>
              {(data?.dayKcal ?? [0, 0, 0, 0, 0, 0, 0]).map((kcal, index) => (
                <View key={index} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                  <View style={{ width: '70%', height: Math.max(8, (kcal / Math.max(...(data?.dayKcal ?? [1]), 1)) * 56), borderRadius: 3, backgroundColor: colors.textPrimary }} />
                  <AppText variant="caption2" tone="tertiary">{data?.dayLabel[index] ?? ''}</AppText>
                </View>
              ))}
            </View>
          </Glass>
        </Animated.View>
      </ScrollView>
    </>
  );
}

function MiniRing({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const progress = Math.max(0, Math.min(1, goal > 0 ? value / goal : 0));
  const r = 28;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ alignItems: 'center', width: 96, gap: 4 }}>
      <Svg width={72} height={72}>
        <Circle cx={36} cy={36} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={6} fill="none" />
        <Circle cx={36} cy={36} r={r} stroke={color} strokeWidth={6} fill="none" strokeDasharray={`${c * progress} ${c}`} strokeLinecap="round" rotation={-90} origin="36,36" />
      </Svg>
      <AppText variant="caption2" tone="secondary" style={{ position: 'absolute', top: 28 }}>{label}</AppText>
      <AppText variant="caption1">{value}{unit}</AppText>
      <AppText variant="caption2" tone="tertiary">{goal}{unit}</AppText>
    </View>
  );
}

async function loadDash(): Promise<Dash> {
  const today = todayISO();
  const week = daysBetween(addDays(today, -6), today);
  const [active, finished, routines, checkin, meals, ...days] = await Promise.all([
    activeWorkout(),
    listFinishedWorkouts(),
    listRoutines(),
    getCheckIn(today),
    listMeals(),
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
    dayKcal: days.map((entries) => entries.reduce((total, entry) => total + (entry.values.kcal ?? 0), 0)),
    dayLabel: week.map((iso) => 'SMTWTFS'[new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).getDay()]),
    routineName: routine?.name ?? null,
    meals: meals.map((meal) => ({
      key: meal.nameKey ?? 'snacks',
      kcal: todayEntries.filter((entry) => entry.mealId === meal.id).reduce((total, entry) => total + (entry.values.kcal ?? 0), 0),
    })),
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
