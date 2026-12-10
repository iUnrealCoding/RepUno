import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { listEntries } from '@/db/user';
import type { Entry } from '@/db/types';
import { formatDay } from '@/features/dates';
import { aggregateDay, type NutrientTotal } from '@/features/nutrition/aggregate';
import { NUTRIENT_GROUPS, NUTRIENT_KEYS, nutrientsInGroup } from '@/features/nutrition/nutrients';
import { epaDhaReference, referenceFor } from '@/features/nutrition/references';
import { useApp } from '@/features/state';
import { formatNumber } from '@/features/units/convert';
import { DaySwitcher } from '@/ui/day-switcher';
import { PressableScale } from '@/ui/pressable';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { NutrientBar } from '@/ui/nutrient-bar';
import { AppText } from '@/ui/text';
import { useChromeInset } from '@/ui/chrome';
import { colors, rings, space } from '@/ui/theme';

const GROUP_KEY = {
  energy: 'groupEnergy',
  carbohydrate: 'groupCarbohydrate',
  fat: 'groupFat',
  vitamin: 'groupVitamin',
  mineral: 'groupMineral',
  other: 'groupOther',
} as const;

export default function NutritionScreen() {
  const { t, language, date, shiftDate, profile, revision } = useApp();
  const bottom = useChromeInset();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void listEntries(date).then((rows) => {
      if (!cancelled) setEntries(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [date, revision]);

  function moveDay(days: -1 | 1) {
    if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    shiftDate(days);
  }

  const totals = aggregateDay(
    entries.map((entry) => ({ values: entry.values, source: entry.source })),
    NUTRIENT_KEYS,
  );
  const byKey = new Map(totals.map((total) => [total.key, total]));
  const ctx = {
    sex: profile?.sex ?? 'male',
    age: profile?.age ?? 30,
    weightKg: profile?.weightKg ?? 70,
    energyKcal: profile?.kcalTarget ?? 0,
  } as const;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: bottom, gap: space.lg }}
      >
        <HeroBanner kicker={t('nutrition')} title={t('micros')} detail={formatDay(date, language)} />
        <DaySwitcher
          label={formatDay(date, language)}
          previousLabel={t('previousDay')}
          nextLabel={t('nextDay')}
          onPrevious={() => moveDay(-1)}
          onNext={() => moveDay(1)}
        />

        {entries.length === 0 ? (
          <Glass>
            <AppText variant="title2">{t('nutrition')}</AppText>
            <AppText variant="body" tone="secondary">
              {t('nutritionEmpty')}
            </AppText>
          </Glass>
        ) : (
          NUTRIENT_GROUPS.map((group) => (
            <View key={group} style={{ gap: space.sm }}>
              <AppText variant="title3">{t(GROUP_KEY[group])}</AppText>
              <Glass>
                {nutrientsInGroup(group).map((meta, index) => (
                  <NutrientRow
                    key={meta.key}
                    showAll={showAll}
                    total={byKey.get(meta.key)}
                    label={language === 'de' ? meta.labelDe : meta.labelEn}
                    unit={meta.unit}
                    digits={meta.digits}
                    reference={referenceFor(meta.key, ctx)}
                    color={groupColor(group)}
                    language={language}
                    divider={index > 0}
                    incompleteLabel={t('incomplete')}
                    lowLabel={t('lowerConfidence')}
                  />
                ))}
                {group === 'fat' ? (
                  <EpaRow
                    epa={byKey.get('epa_g')}
                    dha={byKey.get('dha_g')}
                    language={language}
                    label={t('epaDha')}
                    incompleteLabel={t('incomplete')}
                  />
                ) : null}
              </Glass>
            </View>
          ))
        )}
        <PressableScale haptic="selection" accessibilityLabel={showAll ? t('hideEmpty') : t('showAll')} onPress={() => setShowAll((value) => !value)}>
          <AppText variant="body" tone="accent">{showAll ? t('hideEmpty') : t('showAll')}</AppText>
        </PressableScale>
        <AppText variant="caption1" tone="tertiary">
          {t('nutritionFoot')}
        </AppText>
        <AppText variant="caption1" tone="tertiary">
          {t('disclaimer')}
        </AppText>
      </ScrollView>
    </>
  );
}

function NutrientRow({
  showAll = true,
  total,
  label,
  unit,
  digits,
  reference,
  color,
  language,
  divider,
  incompleteLabel,
  lowLabel,
}: {
  total: NutrientTotal | undefined;
  label: string;
  unit: string;
  digits: number;
  reference: ReturnType<typeof referenceFor>;
  color: string;
  language: 'en' | 'de';
  divider: boolean;
  incompleteLabel: string;
  lowLabel: string;
  showAll?: boolean;
}) {
  const amount = total?.amount ?? 0;
  const known = (total?.foodsWithValue ?? 0) > 0;
  if (!showAll && (!known || amount <= 0)) return null;
  const fraction = reference && reference.amount > 0 ? amount / reference.amount : 0;
  const over = reference?.kind === 'limit' && amount > reference.amount;
  return (
    <View style={{ gap: 8, paddingTop: divider ? space.md : 0, borderTopWidth: divider ? 1 : 0, borderTopColor: colors.separator, marginTop: divider ? space.md : 0 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <AppText variant="body" style={{ flex: 1 }}>
          {label}
        </AppText>
        <AppText variant="body">
          {known ? formatNumber(amount, digits, language) : '—'} {unit}
        </AppText>
      </View>
      {reference ? <NutrientBar fraction={known ? fraction : 0} over={over} color={color} /> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <AppText variant="caption1" tone={total?.incomplete ? 'secondary' : 'tertiary'}>
          {total?.incomplete ? incompleteLabel : reference ? `${Math.round(fraction * 100)}%` : ''}
        </AppText>
        <AppText variant="caption1" tone={total?.lowConfidence ? 'secondary' : 'tertiary'}>
          {total?.lowConfidence ? lowLabel : reference?.kind === 'limit' ? reference.note : ''}
        </AppText>
      </View>
    </View>
  );
}

function EpaRow({
  epa,
  dha,
  language,
  label,
  incompleteLabel,
}: {
  epa: NutrientTotal | undefined;
  dha: NutrientTotal | undefined;
  language: 'en' | 'de';
  label: string;
  incompleteLabel: string;
}) {
  if (!epa?.foodsWithValue && !dha?.foodsWithValue) return null;
  const amount = (epa?.amount ?? 0) + (dha?.amount ?? 0);
  const ref = epaDhaReference();
  const incomplete = Boolean(epa?.incomplete || dha?.incomplete);
  return (
    <View style={{ gap: 8, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.separator, marginTop: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="body">{formatNumber(amount, 2, language)} g</AppText>
      </View>
      <NutrientBar fraction={amount / ref.amount} over={false} />
      <AppText variant="caption1" tone="tertiary">
        {incomplete ? incompleteLabel : `${Math.round((amount / ref.amount) * 100)}% · ${ref.note}`}
      </AppText>
    </View>
  );
}

function groupColor(group: (typeof NUTRIENT_GROUPS)[number]): string {
  if (group === 'energy') return rings.calories;
  if (group === 'carbohydrate') return rings.carbs;
  if (group === 'fat') return rings.fat;
  return 'rgba(255,255,255,0.88)';
}
