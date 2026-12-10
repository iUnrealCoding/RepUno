import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { listFinishedWorkouts, setsForWorkout } from '@/db/train';
import { todayISO, addDays } from '@/features/dates';
import { useApp } from '@/features/state';
import { catalogById } from '@/features/train/catalog';
import { Glass } from '@/ui/glass';
import { MuscleMap } from '@/ui/muscle-map';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Card = {
  id: number;
  name: string | null;
  startedAt: number;
  finishedAt: number | null;
  volume: number;
  sets: number;
  muscles: string[];
};

export default function WorkoutHistoryScreen() {
  const { t, language } = useApp();
  const [rows, setRows] = useState<Card[]>([]);

  useFocusEffect(
    useCallback(() => {
      void listFinishedWorkouts().then(async (finished) => {
        const cards = await Promise.all(finished.map(async (row) => {
          const logged = await setsForWorkout(row.id);
          const muscles = [...new Set(logged.map((set) => catalogById(set.exerciseKey)?.muscle).filter((muscle) => muscle != null))];
          return { id: row.id, name: row.name, startedAt: row.startedAt, finishedAt: row.finishedAt, volume: row.volume, sets: logged.length, muscles };
        }));
        setRows(cards);
      });
    }, []),
  );

  const locale = language === 'de' ? 'de-DE' : 'en-GB';
  const cutoff = addDays(todayISO(), -6);
  const week = rows.filter((row) => stamp(row.finishedAt ?? row.startedAt) >= cutoff);
  const weekVolume = week.reduce((sum, row) => sum + row.volume, 0);
  const weekMinutes = week.reduce((sum, row) => sum + Math.max(0, ((row.finishedAt ?? row.startedAt) - row.startedAt) / 60000), 0);
  const trained = new Set(rows.map((row) => stamp(row.finishedAt ?? row.startedAt)));
  const today = todayISO();
  const days = Array.from({ length: 28 }, (_, index) => addDays(today, index - 27));

  return (
    <>
      <Stack.Title large>{t('history')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <Glass style={{ gap: 8 }}>
          <AppText variant="kicker" tone="secondary">{t('dashWeek')}</AppText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat label={t('volume')} value={`${Math.round(weekVolume)}`} unit={t('kgLabel')} />
            <Stat label={t('history')} value={`${week.length}`} />
            <Stat label={t('duration')} value={`${Math.round(weekMinutes)}`} unit="min" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingRight: 8 }}>
            {days.map((iso) => {
              const on = trained.has(iso);
              const day = Number(iso.slice(8));
              return (
                <View key={iso} style={{ width: 32, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface }}>
                  <AppText variant="caption2" tone={on ? 'onAccent' : 'tertiary'}>{day}</AppText>
                </View>
              );
            })}
          </ScrollView>
        </Glass>
        {rows.length === 0 ? <AppText variant="body" tone="secondary">{t('noHistory')}</AppText> : null}
        {rows.map((item) => {
          const when = new Date(item.finishedAt ?? item.startedAt);
          const minutes = Math.max(1, Math.round(((item.finishedAt ?? item.startedAt) - item.startedAt) / 60000));
          const heat = Object.fromEntries(item.muscles.map((muscle) => [muscle, 0.9]));
          return (
            <PressableScale key={item.id} feedback="row" haptic="selection" onPress={() => router.push({ pathname: '/workout-detail', params: { id: String(item.id) } })}>
              <Glass>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <View style={{ width: 52, height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.hairlineStrong, alignItems: 'center', justifyContent: 'center' }}>
                    <AppText variant="caption2">{when.toLocaleDateString(locale, { day: '2-digit' })}</AppText>
                    <AppText variant="caption2" tone="secondary">{when.toLocaleDateString(locale, { month: 'short' })}</AppText>
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <AppText variant="headline">{item.name ?? t('train')}</AppText>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      <Chip label={`${Math.round(item.volume)} ${t('kgLabel')}`} />
                      <Chip label={`${item.sets} ${t('set')}`} />
                      <Chip label={`${minutes} min`} />
                    </View>
                  </View>
                  <MuscleMap mini heat={heat} />
                </View>
              </Glass>
            </PressableScale>
          );
        })}
      </ScrollView>
    </>
  );
}

function stamp(ms: number): string {
  const date = new Date(ms);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <AppText variant="caption2" tone="tertiary">{label}</AppText>
      <AppText variant="title3">{value}{unit ? ` ${unit}` : ''}</AppText>
    </View>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(146,232,42,0.16)' }}>
      <AppText variant="caption2" tone="exercise">{label}</AppText>
    </View>
  );
}
