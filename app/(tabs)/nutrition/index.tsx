import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { addWater, applyTemplate, listTemplates, saveTemplate, waterTarget, waterTotal, type MealTemplate, type TemplateItem } from '@/db/diary';
import { deleteEntry, isCelebrated, listEntries, listMeals, markCelebrated } from '@/db/user';
import { mealTitle, type Entry, type Meal } from '@/db/types';
import { formatDay, isToday } from '@/features/dates';
import { useApp } from '@/features/state';
import { displayEnergy, formatEnergy, formatNumber } from '@/features/units/convert';
import { SectionHeader } from '@/ui/brand';
import { CountUp } from '@/ui/count-up';
import { SwipeRow } from '@/ui/system';
import { DaySwitcher } from '@/ui/day-switcher';
import { MealGlyph } from '@/ui/glyphs';
import { DisplayHeader } from '@/ui/hero';
import { Glass } from '@/ui/glass';
import { ActivityRings, GlowRing } from '@/ui/glow-ring';
import { Icon } from '@/ui/icon';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, rings, space, tabClearance } from '@/ui/theme';

export default function TodayScreen() {
  const { t, language, date, shiftDate, profile, revision, refresh, foodKind } = useApp();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [celebrated, setCelebrated] = useState(false);
  const [water, setWater] = useState(0);
  const [waterGoal, setWaterGoal] = useState(2500);
  const [templates, setTemplates] = useState<MealTemplate[]>([]);
  const tx = useSharedValue(0);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listMeals(), listEntries(date), isCelebrated(date), waterTotal(date), waterTarget(), listTemplates()]).then(([mealRows, entryRows, flag, ml, goal, saved]) => {
      if (cancelled) return;
      setMeals(mealRows);
      setEntries(entryRows);
      setCelebrated(flag);
      setWater(ml);
      setWaterGoal(goal);
      setTemplates(saved);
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
      const direction = event.translationX < -72 ? 1 : event.translationX > 72 ? -1 : 0;
      tx.set(withSpring(0, { mass: 0.4, damping: 16, stiffness: 180, velocity: event.velocityX }));
      if (direction !== 0) scheduleOnRN(moveDay, direction);
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() * 0.42 }] }));

  const title = isToday(date) ? t('today') : formatDay(date, language);

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabClearance, gap: space.md }}
      >
        <DisplayHeader title={title} date={formatDay(date, language)} />
        {foodKind === 'sample' && process.env.EXPO_OS !== 'web' ? (
          <PressableScale feedback="row" haptic="selection" onPress={() => router.push('/database')}>
            <Glass>
              <AppText variant="subheadline">{t('starterBanner')}</AppText>
              <AppText variant="footnote" tone="accent">
                {t('getFullDatabase')}
              </AppText>
            </Glass>
          </PressableScale>
        ) : null}

        <GestureDetector gesture={pan}>
          <Animated.View key={date} entering={FadeIn.duration(280)} style={slide}>
            <DaySwitcher
              label={formatDay(date, language)}
              previousLabel={t('previousDay')}
              nextLabel={t('nextDay')}
              onPrevious={() => moveDay(-1)}
              onNext={() => moveDay(1)}
            />

            <Glass style={{ marginTop: space.md, alignItems: 'center', gap: space.lg }}>
              <ActivityRings
                size={292}
                tracks={[
                  { progress: ratio, color: rings.calories, label: t('calories') },
                  { progress: (profile?.proteinG ?? 0) > 0 ? protein / (profile?.proteinG ?? 1) : 0, color: rings.protein, label: t('protein'), delayMs: 80 },
                  { progress: (profile?.carbsG ?? 0) > 0 ? carbs / (profile?.carbsG ?? 1) : 0, color: rings.carbs, label: t('carbs'), delayMs: 150 },
                ]}
              >
                <CountUp
                  value={displayEnergy(Math.abs(remaining), unit)}
                  language={language}
                  tone={over ? 'move' : 'primary'}
                  style={{ fontSize: 52, lineHeight: 56, fontWeight: '700' }}
                />
                <AppText variant="footnote" tone="secondary">
                  {over ? t('over') : t('remaining')} · {unit === 'kj' ? t('kj') : t('kcal')}
                </AppText>
              </ActivityRings>
              <AppText variant="footnote" tone="tertiary">
                {formatEnergy(consumed, unit, language)} / {formatEnergy(kcalTarget, unit, language)} {unit === 'kj' ? t('kj') : t('kcal')}
              </AppText>
              {ratio >= 0.98 && ratio <= 1.05 ? (
                <AppText variant="footnote" tone="exercise" style={{ letterSpacing: 0.4 }}>
                  {t('goalReached')}
                </AppText>
              ) : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' }}>
                <Macro label={t('protein')} color={rings.protein} amount={protein} target={profile?.proteinG ?? 0} delay={70} language={language} />
                <Macro label={t('carbs')} color={rings.carbs} amount={carbs} target={profile?.carbsG ?? 0} delay={140} language={language} />
                <Macro label={t('fat')} color={rings.fat} amount={fat} target={profile?.fatG ?? 0} delay={210} language={language} />
              </View>
            </Glass>
          </Animated.View>
        </GestureDetector>
        <Glass style={{ gap: space.sm }}>
          <SectionHeader title={t('water')} />
          <WaterFill fraction={waterGoal > 0 ? water / waterGoal : 0} />
          <AppText variant="title3">{formatNumber(water, 0, language)} / {formatNumber(waterGoal, 0, language)} ml</AppText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <PressableScale haptic="light" accessibilityLabel="+250" onPress={() => void addWater(date, 250).then(refresh)} style={{ flex: 1 }}>
              <View style={{ minHeight: 44, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><AppText variant="headline" tone="stand">+250</AppText></View>
            </PressableScale>
            <PressableScale haptic="light" accessibilityLabel="+500" onPress={() => void addWater(date, 500).then(refresh)} style={{ flex: 1 }}>
              <View style={{ minHeight: 44, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><AppText variant="headline" tone="stand">+500</AppText></View>
            </PressableScale>
          </View>
        </Glass>
        <PressableScale feedback="row" haptic="selection" onPress={() => router.push({ pathname: '/meal-photo', params: { date } })}>
          <AppText variant="body" tone="accent">{t('mealPhoto')}</AppText>
        </PressableScale>
        <PressableScale feedback="row" haptic="selection" onPress={() => router.push('/(tabs)/nutrition/micros')}>
          <AppText variant="body" tone="accent">
            {t('micros')}
          </AppText>
        </PressableScale>

        {meals.map((meal) => {
          const rows = entries.filter((entry) => entry.mealId === meal.id);
          const mealKcal = rows.reduce((total, entry) => total + (entry.values.kcal ?? 0), 0);
          return (
            <View key={meal.id} style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ width: 16, alignItems: 'center' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, marginTop: 18 }} />
                <View style={{ width: 2, flex: 1, backgroundColor: colors.separator, marginTop: 4 }} />
              </View>
            <Glass style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <MealGlyph name={meal.nameKey ?? 'snacks'} />
                <AppText variant="headline" style={{ flex: 1 }}>{mealTitle(meal, t)}</AppText>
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
                  <SwipeRow key={entry.id} onDelete={() => void deleteEntry(entry.id).then(refresh)} onEdit={() => openEntry(entry, date)}>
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
                  </SwipeRow>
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
              <PressableScale haptic="selection" onPress={() => void saveTemplate(mealTitle(meal, t), meal.id, rows.map(templateItem)).then(refresh)}>
                <AppText variant="footnote" tone="secondary">{t('saveTemplate')}</AppText>
              </PressableScale>
            </Glass>
            </View>
          );
        })}

        {templates.length > 0 ? (
          <Glass style={{ gap: space.sm }}>
            <AppText variant="headline">{t('templates')}</AppText>
            {templates.map((template) => (
              <PressableScale key={template.id} haptic="selection" onPress={() => {
                const mealId = template.mealId ?? meals[0]?.id;
                if (!mealId) return;
                void applyTemplate(template, date, mealId).then(refresh);
              }}>
                <AppText variant="body">{template.name}</AppText>
              </PressableScale>
            ))}
          </Glass>
        ) : null}
        <PressableScale feedback="row" haptic="selection" onPress={() => router.push('/meals')}>
          <AppText variant="body" tone="secondary">
            {t('addMeal')}
          </AppText>
        </PressableScale>
      </ScrollView>
    </>
  );
}

function templateItem(entry: Entry): TemplateItem {
  return {
    name: entry.name,
    grams: entry.grams,
    kcal: entry.values.kcal ?? 0,
    proteinG: entry.values.protein_g ?? 0,
    carbsG: entry.values.carbs_g ?? 0,
    fatG: entry.values.fat_g ?? 0,
    mealId: entry.mealId,
  };
}

function Macro({
  label,
  color,
  amount,
  target,
  delay,
  language,
}: {
  label: string;
  color: string;
  amount: number;
  target: number;
  delay: number;
  language: 'en' | 'de';
}) {
  const left = Math.max(target - amount, 0);
  return (
    <View style={{ alignItems: 'center', gap: 8, flex: 1 }}>
      <GlowRing progress={target > 0 ? amount / target : 0} color={color} size={72} stroke={8} delayMs={delay} label={label} />
      <CountUp value={amount} digits={amount >= 100 ? 0 : 1} language={language} variant="headline" />
      <AppText variant="caption1" tone="secondary">
        {label}
      </AppText>
      <AppText variant="caption2" tone="tertiary">
        {formatNumber(left, 0, language)} g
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

function WaterFill({ fraction }: { fraction: number }) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withTiming(Math.max(0, Math.min(fraction, 1)), { duration: 700 }));
  }, [fraction, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.get() * 100}%` }));
  return (
    <View style={{ height: 18, borderRadius: 9, backgroundColor: 'rgba(30,228,225,0.16)', overflow: 'hidden' }}>
      <Animated.View style={[{ height: 18, borderRadius: 9, backgroundColor: '#1EE4E1' }, fill]} />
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
