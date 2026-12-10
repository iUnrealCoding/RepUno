import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { getCheckIn } from '@/db/checkin';
import { activeWorkout, listFinishedWorkouts, listRoutines, type Routine } from '@/db/train';
import { listEntries, listMeals } from '@/db/user';
import { addDays, formatDay, todayISO } from '@/features/dates';
import { currentStreak, daysBetween } from '@/features/home/summary';
import { readinessScore } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { formatEnergy } from '@/features/units/convert';
import { Glass } from '@/ui/glass';
import { ActivityRings, GlowRing } from '@/ui/glow-ring';
import { DisplayHeader, MeshBackdrop } from '@/ui/hero';
import { MealGlyph } from '@/ui/glyphs';
import { PressableScale } from '@/ui/pressable';
import { EmptyState, Skeleton } from '@/ui/system';
import { AppText } from '@/ui/text';
import { rings, space, tabClearance } from '@/ui/theme';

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
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={loading && data != null} onRefresh={load} tintColor={rings.calories} />}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabClearance, gap: 12 }}
      >
        <DisplayHeader title={t('home')} date={formatDay(todayISO(), language)} />
        {loading && !data ? <Skeleton height={280} /> : null}
        {error ? <EmptyState title={t('couldNotOpen')} body={error} action={t('retry')} onAction={load} /> : null}
        {data ? (
          <Animated.View entering={FadeIn.duration(280)} style={{ gap: space.lg }}>
            <MeshBackdrop>
              <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{t('today')}</AppText>
              <View style={{ alignItems: 'center' }}>
                <ActivityRings
                  size={168}
                  tracks={[
                    { progress: target > 0 ? data.kcal / target : 0, color: rings.calories, label: t('calories') },
                    { progress: (profile?.proteinG ?? 0) > 0 ? data.protein / (profile?.proteinG ?? 1) : 0, color: rings.protein, label: t('protein') },
                    { progress: (profile?.carbsG ?? 0) > 0 ? data.carbs / (profile?.carbsG ?? 1) : 0, color: rings.carbs, label: t('carbs') },
                  ]}
                >
                  <AppText variant="metric" style={{ color: '#FFFFFF', fontSize: 42, lineHeight: 46 }}>{formatEnergy(Math.abs(remaining), profile?.unitEnergy ?? 'kcal', language)}</AppText>
                  <AppText variant="caption1" style={{ color: 'rgba(255,255,255,0.8)' }}>{remaining < 0 ? t('over') : t('kcalLeft')}</AppText>
                </ActivityRings>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Legend color={rings.calories} label={t('calories')} value={`${Math.round(data.kcal)} / ${target}`} />
                <Legend color={rings.protein} label={t('protein')} value={`${Math.round(data.protein)}g`} />
                <Legend color={rings.carbs} label={t('carbs')} value={`${Math.round(data.carbs)}g`} />
                <Legend color={rings.fat} label={t('fat')} value={`${Math.round(data.fat)}g`} />
              </View>
            </MeshBackdrop>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Gauge label={t('dashReadiness')} value={data.readiness ?? 0} color={rings.carbs} onPress={() => router.push('/recover')} />
              <Gauge label={t('strain')} value={Math.min(100, data.weekWorkouts * 18)} color={rings.calories} onPress={() => router.push('/analytics')} />
              <Gauge label={t('dashStreak')} value={Math.min(100, data.streak * 12)} color={rings.protein} caption={String(data.streak)} onPress={() => router.push('/score')} />
            </View>
            <Glass style={{ gap: 8 }}>
              <AppText variant="kicker" tone="secondary">{t('dashWeek')}</AppText>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 88 }}>
                {data.dayKcal.map((kcal, day) => {
                  const peak = Math.max(...data.dayKcal, target, 1);
                  return (
                    <View key={day} style={{ alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 18, height: Math.max(8, (kcal / peak) * 56), borderRadius: 6, backgroundColor: kcal >= target * 0.9 ? rings.protein : rings.calories }} />
                      <AppText variant="caption2" tone="tertiary">{data.dayLabel[day]}</AppText>
                    </View>
                  );
                })}
              </View>
            </Glass>
            <PressableScale haptic="light" onPress={() => router.push(data.resumeId ? { pathname: '/workout', params: { id: String(data.resumeId) } } : '/(tabs)/train')}>
              <MeshBackdrop>
                <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{t('todayWorkout')}</AppText>
                <AppText variant="title2" style={{ color: '#FFFFFF' }}>{data.routineName ?? t('pushDay')}</AppText>
                <AppText variant="footnote" style={{ color: 'rgba(255,255,255,0.8)' }}>{t('benchRow')}</AppText>
                <AppText variant="caption1" style={{ color: '#FFFFFF' }}>{data.workoutTitle ?? t('resumeWorkout')}</AppText>
              </MeshBackdrop>
            </PressableScale>
            <Glass style={{ gap: 12 }}>
              <AppText variant="kicker" tone="secondary">{t('nutrition')}</AppText>
              {data.meals.map((meal) => (
                <View key={meal.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <MealGlyph name={meal.key} />
                  <AppText variant="body" style={{ flex: 1 }}>{mealLabel(meal.key, t)}</AppText>
                  <AppText variant="body" tone="secondary">{Math.round(meal.kcal)} kcal</AppText>
                </View>
              ))}
            </Glass>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Insight text={data.readiness != null && data.readiness < 60 ? t('insightEasy') : t('insightReady')} />
              <Insight text={data.protein < (profile?.proteinG ?? 1) ? t('insightProtein') : t('insightProteinMet')} />
              <Insight text={`${data.streak} ${t('dashStreak')}`} />
            </ScrollView>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label={t('dashLogFood')} onPress={() => router.push('/(tabs)/nutrition')} />
              <Chip label={t('dashStartTrain')} onPress={() => router.push('/(tabs)/train')} />
              <Chip label={t('water')} onPress={() => router.push('/(tabs)/nutrition')} />
              <Chip label={t('dashWeighIn')} onPress={() => router.push('/(tabs)/progress')} />
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>
    </>
  );
}

function mealLabel(key: string, t: (name: 'breakfast' | 'lunch' | 'dinner' | 'snacks') => string): string {
  if (key === 'breakfast' || key === 'lunch' || key === 'dinner' || key === 'snacks') return t(key);
  return key;
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2, maxWidth: 78 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <AppText variant="caption2" style={{ color: 'rgba(255,255,255,0.7)' }}>{label}</AppText>
      <AppText variant="caption1" style={{ color: '#FFFFFF' }}>{value}</AppText>
    </View>
  );
}

function Gauge({ label, value, color, caption, onPress }: { label: string; value: number; color: string; caption?: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} style={{ flex: 1 }}>
      <Glass style={{ alignItems: 'center', gap: 4 }}>
        <GlowRing progress={value / 100} color={color} size={72} stroke={7} label={label}>
          <AppText variant="caption1">{caption ?? String(Math.round(value))}</AppText>
        </GlowRing>
        <AppText variant="caption2" tone="secondary">{label}</AppText>
      </Glass>
    </PressableScale>
  );
}

function Insight({ text }: { text: string }) {
  return (
    <Glass style={{ width: 220 }}>
      <AppText variant="footnote">{text}</AppText>
    </Glass>
  );
}

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress}>
      <Glass style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
        <AppText variant="footnote">{label}</AppText>
      </Glass>
    </PressableScale>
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
