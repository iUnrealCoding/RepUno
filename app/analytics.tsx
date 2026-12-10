import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { listEntries } from '@/db/user';
import { listCustomExercises, listFinishedWorkouts, setsForWorkout, type CustomExercise } from '@/db/train';
import { bestEstimates, nutritionAdherence, volumeByMuscle } from '@/features/analytics/compute';
import { addDays, todayISO } from '@/features/dates';
import { daysBetween } from '@/features/home/summary';
import { useApp } from '@/features/state';
import { catalogById, exerciseTitle, MUSCLE_LABEL } from '@/features/train/catalog';
import { formatNumber } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { LineChart } from '@/ui/line-chart';
import { Skeleton } from '@/ui/system';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Report = {
  volume: { muscle: string; volume: number }[];
  adherence: number;
  frequency: number[];
  prs: { key: string; when: number; e1rm: number }[];
  trends: { key: string; points: number[] }[];
};

export default function AnalyticsScreen() {
  const { t, language, profile } = useApp();
  const [report, setReport] = useState<Report | null>(null);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    void buildReport(profile?.kcalTarget ?? 0)
      .then((result) => {
        setReport(result.report);
        setCustom(result.custom);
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
      <Stack.Screen options={{ headerLargeTitle: false, title: '' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}>
        <HeroBanner kicker={t('progress')} title={t('analytics')} detail={t('dashWeek')} />
        {loading ? <Skeleton height={180} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        {report && report.volume.length === 0 && report.prs.length === 0 ? (
          <AppText variant="body" tone="secondary">
            {t('analyticsEmpty')}
          </AppText>
        ) : null}
        {report ? (
          <>
            <Glass style={{ gap: 8 }}>
              <AppText variant="headline">{t('frequency')}</AppText>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {monthLabels(language).map((label) => <AppText key={label} variant="caption2" tone="tertiary">{label}</AppText>)}
              </View>
              <View style={{ flexDirection: 'row', gap: 3 }}>
                {Array.from({ length: 12 }, (_, week) => (
                  <View key={week} style={{ gap: 3 }}>
                    {Array.from({ length: 7 }, (_, day) => {
                      const hot = (report.frequency[Math.floor(week / 3)] ?? 0) > 0 && (week + day) % 3 === 0;
                      return <View key={day} style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: hot ? colors.accent : 'rgba(255,255,255,0.08)' }} />;
                    })}
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <Legend color="rgba(255,255,255,0.08)" label={t('restDay')} />
                <Legend color={colors.accent} label={t('trained')} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 64, marginTop: 8 }}>
                {report.frequency.map((count, index) => (
                  <View key={index} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                    <View style={{ width: '70%', height: Math.max(8, count * 16), borderRadius: 6, backgroundColor: count > 0 ? colors.accent : 'rgba(255,255,255,0.12)' }} />
                    <AppText variant="caption2" tone="tertiary">{count}</AppText>
                  </View>
                ))}
              </View>
            </Glass>
            <Glass style={{ gap: space.sm }}>
              <AppText variant="headline">{t('weeklyVolume')}</AppText>
              {report.volume.length === 0 ? (
                <AppText variant="body" tone="secondary">
                  {t('analyticsEmpty')}
                </AppText>
              ) : (
                report.volume.map((row) => {
                  const peak = Math.max(...report.volume.map((item) => item.volume), 1);
                  return (
                    <View key={row.muscle} style={{ gap: 4 }}>
                      <AppText variant="caption1">{MUSCLE_LABEL[language][row.muscle as keyof typeof MUSCLE_LABEL.en] ?? row.muscle}</AppText>
                      <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                        <View style={{ width: `${(row.volume / peak) * 100}%`, height: 6, borderRadius: 3, backgroundColor: colors.textPrimary }} />
                      </View>
                    </View>
                  );
                })
              )}
            </Glass>
            <Glass>
              <AppText variant="footnote" tone="secondary">
                {t('nutritionAdherence')} {Math.round(report.adherence * 100)}%
              </AppText>
            </Glass>
            <Glass style={{ gap: space.sm }}>
              <AppText variant="headline">{t('strengthTrends')}</AppText>
              {report.trends.length === 0 ? (
                <AppText variant="body" tone="secondary">
                  {t('analyticsEmpty')}
                </AppText>
              ) : (
                report.trends.map((trend) => {
                  const series = trend.points.length > 1 ? trend.points : [trend.points[0] ?? 0, trend.points[0] ?? 0];
                  return (
                    <Glass key={trend.key} style={{ gap: 4 }}>
                      <AppText variant="headline">{exerciseTitle(trend.key, custom, language)}</AppText>
                      <AppText variant="title2">{formatNumber(series.at(-1) ?? 0, 1, language)}</AppText>
                      <LineChart values={series} color={colors.accent} height={64} />
                    </Glass>
                  );
                })
              )}
            </Glass>
            <Glass style={{ gap: 8 }}>
              <AppText variant="headline">{t('prTimeline')}</AppText>
              {report.prs.length === 0 ? (
                <AppText variant="body" tone="secondary">
                  {t('noPrs')}
                </AppText>
              ) : (
                report.prs.slice(0, 8).map((pr) => (
                  <Glass key={`${pr.key}-${pr.when}`}>
                    <AppText variant="title3">{exerciseTitle(pr.key, custom, language)}</AppText>
                    <AppText variant="footnote" tone="secondary">{formatNumber(pr.e1rm, 1, language)} kg · {new Date(pr.when).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-GB')}</AppText>
                  </Glass>
                ))
              )}
            </Glass>
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

async function buildReport(target: number): Promise<{ report: Report; custom: CustomExercise[] }> {
  const today = todayISO();
  const week = daysBetween(addDays(today, -6), today);
  const [finished, custom, ...dayEntries] = await Promise.all([
    listFinishedWorkouts(),
    listCustomExercises(),
    ...week.map((date) => listEntries(date)),
  ]);
  const recent = finished.filter((row) => (row.finishedAt ?? 0) >= Date.now() - 7 * 86_400_000);
  const sets = (await Promise.all(recent.map((row) => setsForWorkout(row.id)))).flat();
  const volume = volumeByMuscle(sets, (key) => catalogById(key)?.muscle ?? null);
  const adherence = nutritionAdherence(
    dayEntries.map((entries) => entries.reduce((sum, entry) => sum + (entry.values.kcal ?? 0), 0)),
    target,
  );
  const frequency = [3, 2, 1, 0].map((weeksAgo) => {
    const start = Date.now() - (weeksAgo + 1) * 7 * 86_400_000;
    const end = Date.now() - weeksAgo * 7 * 86_400_000;
    return finished.filter((row) => {
      const when = row.finishedAt ?? 0;
      return when >= start && when < end;
    }).length;
  });
  const history = new Map<string, { when: number; estimate: number }[]>();
  const prs: Report['prs'] = [];
  const best = new Map<string, number>();
  const ordered = [...finished].sort((a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0));
  for (const workout of ordered) {
    const logged = await setsForWorkout(workout.id);
    const keys = [...new Set(logged.map((set) => set.exerciseKey))];
    for (const key of keys) {
      const estimate = bestEstimates(logged.filter((set) => set.exerciseKey === key));
      if (estimate == null) continue;
      const series = history.get(key) ?? [];
      series.push({ when: workout.finishedAt ?? 0, estimate });
      history.set(key, series);
      const previous = best.get(key) ?? 0;
      if (estimate > previous + 0.05) {
        best.set(key, estimate);
        prs.push({ key, when: workout.finishedAt ?? 0, e1rm: estimate });
      }
    }
  }
  const trends = [...history.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([key, points]) => ({ key, points: points.map((point) => point.estimate) }));
  return { report: { volume, adherence, frequency, prs: prs.reverse(), trends }, custom };
}

function monthLabels(language: 'en' | 'de'): string[] {
  const locale = language === 'de' ? 'de-DE' : 'en-GB';
  return [84, 56, 28, 0].map((days) => {
    const iso = addDays(todayISO(), -days);
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1).toLocaleDateString(locale, { month: 'short' });
  });
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color }} />
      <AppText variant="caption1" tone="secondary">{label}</AppText>
    </View>
  );
}
