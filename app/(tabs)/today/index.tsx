import * as Haptics from 'expo-haptics';
import { Stack, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { deleteEntry, isCelebrated, listEntries, listMeals, markCelebrated } from '@/db/user';
import { mealTitle, type Entry, type Meal } from '@/db/types';
import { formatDay, isToday } from '@/features/dates';
import { useApp } from '@/features/state';
import { formatEnergy, formatNumber } from '@/features/units/convert';
import { Icon } from '@/ui/icon';
import { PressableScale } from '@/ui/pressable';
import { Ring } from '@/ui/ring';
import { AppText } from '@/ui/text';
import { colors, radius, rings, space } from '@/ui/theme';

export default function TodayScreen() {
  const { t, language, date, shiftDate, profile, revision, refresh, foodKind } = useApp();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [celebrated, setCelebrated] = useState(false);
  const tx = useSharedValue(0);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listMeals(), listEntries(date), isCelebrated(date)]).then(([mealRows, entryRows, flag]) => {
      if (cancelled) return;
      setMeals(mealRows);
      setEntries(entryRows);
      setCelebrated(flag);
    });
    return () => {
      cancelled = true;
    };
  }, [date, revision]);

  const kcalTarget = profile?.kcalTarget ?? 0;
  const unit = profile?.unitEnergy ?? 'kcal';
  const consumed = sum(entries, 'kcal');
  const protein = sum(entries, 'protein_g');
  const carbs = sum(entries, 'carbs_g');
  const fat = sum(entries, 'fat_g');
  const remaining = kcalTarget - consumed;
  const over = remaining < 0;
  const ratio = kcalTarget > 0 ? consumed / kcalTarget : 0;

  useEffect(() => {
    if (celebrated || kcalTarget <= 0 || entries.length === 0) return;
    if (ratio < 0.98 || ratio > 1.05) return;
    // The ring crossing the goal is derived from the log. The haptic has to fire once, with the caption.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCelebrated(true);
    void markCelebrated(date);
    if (process.env.EXPO_OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [celebrated, date, entries.length, kcalTarget, ratio]);

  const moveDay = useCallback(
    (days: number) => {
      if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      shiftDate(days);
    },
    [shiftDate],
  );

  const pan = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-18, 18])
    .onUpdate((event) => {
      tx.set(event.translationX);
    })
    .onEnd((event) => {
      const direction = event.translationX < -64 ? 1 : event.translationX > 64 ? -1 : 0;
      tx.set(withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: event.velocityX }));
      if (direction !== 0) scheduleOnRN(moveDay, direction);
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() * 0.12 }] }));

  const title = isToday(date) ? t('today') : formatDay(date, language);

  return (
    <>
      <Stack.Title large>{title}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        {foodKind === 'sample' ? (
          <PressableScale feedback="row" haptic="selection" onPress={() => router.push('/database')}>
            <View style={cardStyle}>
              <AppText variant="subheadline">{t('starterBanner')}</AppText>
              <AppText variant="footnote" tone="accent" style={{ marginTop: 6 }}>
                {t('getFullDatabase')}
              </AppText>
            </View>
          </PressableScale>
        ) : null}

        <GestureDetector gesture={pan}>
          <Animated.View style={slide}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PressableScale accessibilityLabel={t('previousDay')} haptic="selection" onPress={() => moveDay(-1)}>
                <Icon name="chevron.left" color={colors.textSecondary} />
              </PressableScale>
              <AppText variant="subheadline" tone="secondary">
                {formatDay(date, language)}
              </AppText>
              <PressableScale accessibilityLabel={t('nextDay')} haptic="selection" onPress={() => moveDay(1)}>
                <Icon name="chevron.right" color={colors.textSecondary} />
              </PressableScale>
            </View>

            <View style={[cardStyle, { marginTop: space.md, alignItems: 'center', gap: space.lg }]}>
              <Ring
                progress={ratio}
                color={rings.calories}
                size={228}
                stroke={16}
                label={t('calories')}
              >
                <AppText variant="title1" tone={over ? 'move' : 'primary'}>
                  {formatEnergy(Math.abs(remaining), unit, language)}
                </AppText>
                <AppText variant="footnote" tone="secondary">
                  {over ? t('over') : t('remaining')} · {unit === 'kj' ? t('kj') : t('kcal')}
                </AppText>
              </Ring>
              {ratio >= 0.98 && ratio <= 1.05 ? (
                <AppText variant="footnote" tone="exercise">
                  {t('goalReached')}
                </AppText>
              ) : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' }}>
                <Macro
                  label={t('protein')}
                  color={rings.protein}
                  amount={protein}
                  target={profile?.proteinG ?? 0}
                  delay={70}
                  unit="g"
                  language={language}
                />
                <Macro
                  label={t('carbs')}
                  color={rings.carbs}
                  amount={carbs}
                  target={profile?.carbsG ?? 0}
                  delay={140}
                  unit="g"
                  language={language}
                />
                <Macro
                  label={t('fat')}
                  color={rings.fat}
                  amount={fat}
                  target={profile?.fatG ?? 0}
                  delay={210}
                  unit="g"
                  language={language}
                />
              </View>
            </View>
          </Animated.View>
        </GestureDetector>

        {meals.map((meal) => {
          const rows = entries.filter((entry) => entry.mealId === meal.id);
          const mealKcal = rows.reduce((total, entry) => total + (entry.values.kcal ?? 0), 0);
          return (
            <View key={meal.id} style={cardStyle}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <AppText variant="headline">{mealTitle(meal, t)}</AppText>
                <AppText variant="subheadline" tone="secondary">
                  {formatEnergy(mealKcal, unit, language)} {unit === 'kj' ? t('kj') : t('kcal')}
                </AppText>
              </View>
              {rows.length === 0 ? (
                <AppText variant="footnote" tone="tertiary" style={{ marginTop: space.sm }}>
                  {t('nothingLogged')}
                </AppText>
              ) : (
                rows.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    language={language}
                    unitLabel={unit === 'kj' ? t('kj') : t('kcal')}
                    energy={formatEnergy(entry.values.kcal ?? 0, unit, language)}
                    onOpen={() => openEntry(entry, date)}
                    onDelete={() => {
                      void deleteEntry(entry.id).then(refresh);
                    }}
                  />
                ))
              )}
              <PressableScale
                feedback="row"
                haptic="selection"
                onPress={() => router.push({ pathname: '/log', params: { mealId: String(meal.id), date } })}
                style={{ marginTop: space.sm, paddingVertical: 4 }}
              >
                <AppText variant="body" tone="accent">
                  {t('addFood')}
                </AppText>
              </PressableScale>
            </View>
          );
        })}

        <PressableScale feedback="row" haptic="selection" onPress={() => router.push('/meals')}>
          <AppText variant="body" tone="secondary">
            {t('addMeal')}
          </AppText>
        </PressableScale>
      </ScrollView>
    </>
  );
}

function Macro({
  label,
  color,
  amount,
  target,
  delay,
  unit,
  language,
}: {
  label: string;
  color: string;
  amount: number;
  target: number;
  delay: number;
  unit: string;
  language: 'en' | 'de';
}) {
  return (
    <View style={{ alignItems: 'center', gap: 8, flex: 1 }}>
      <Ring progress={target > 0 ? amount / target : 0} color={color} size={76} stroke={8} delayMs={delay} label={label} />
      <AppText variant="headline">{formatNumber(amount, amount >= 100 ? 0 : 1, language)}</AppText>
      <AppText variant="caption1" tone="secondary">
        {label}
      </AppText>
      <AppText variant="caption2" tone="tertiary">
        {formatNumber(Math.max(target - amount, 0), 0, language)} {unit}
      </AppText>
    </View>
  );
}

function EntryRow({
  entry,
  energy,
  unitLabel,
  language,
  onOpen,
  onDelete,
}: {
  entry: Entry;
  energy: string;
  unitLabel: string;
  language: 'en' | 'de';
  onOpen: () => void;
  onDelete: () => void;
}) {
  const grams = entry.grams == null ? entry.amountLabel : `${trimNum(entry.grams, language)} g`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: colors.separator, marginTop: space.sm }}>
      <PressableScale feedback="row" haptic="selection" onPress={onOpen} style={{ flex: 1, paddingVertical: 8 }}>
        <AppText variant="body" numberOfLines={1}>
          {entry.name}
        </AppText>
        <AppText variant="caption1" tone="secondary">
          {grams ?? ''}
        </AppText>
      </PressableScale>
      <AppText variant="callout">
        {energy} {unitLabel}
      </AppText>
      <PressableScale accessibilityLabel="Delete" haptic="medium" onPress={onDelete}>
        <Icon name="trash" color={colors.textTertiary} size={18} />
      </PressableScale>
    </View>
  );
}

function openEntry(entry: Entry, date: string) {
  if (entry.source === 'quick' || !entry.foodRef) {
    router.push({ pathname: '/quick-add', params: { entryId: String(entry.id), date, mealId: String(entry.mealId) } });
    return;
  }
  router.push({
    pathname: '/amount',
    params: {
      entryId: String(entry.id),
      source: entry.source,
      ref: entry.foodRef,
      date,
      mealId: String(entry.mealId),
    },
  });
}

function sum(entries: Entry[], key: 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g'): number {
  return entries.reduce((total, entry) => total + (entry.values[key] ?? 0), 0);
}

function trimNum(value: number, language: 'en' | 'de'): string {
  const digits = Number.isInteger(value) ? 0 : 1;
  return new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: digits }).format(value);
}

const cardStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.card,
  borderCurve: 'continuous' as const,
  padding: space.md,
};
