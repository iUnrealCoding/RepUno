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
import { NutrientBar } from '@/ui/nutrient-bar';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';
import { Icon } from '@/ui/icon';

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
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    let cancelled = false;
    void listEntries(date).then((rows) => {
      if (!cancelled) setEntries(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [date, revision]);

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
      <Stack.Title large>{t('nutrition')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <PressableScale accessibilityLabel={t('previousDay')} haptic="selection" onPress={() => shiftDate(-1)}>
            <Icon name="chevron.left" color={colors.textSecondary} />
          </PressableScale>
          <AppText variant="subheadline" tone="secondary">
            {formatDay(date, language)}
          </AppText>
          <PressableScale accessibilityLabel={t('nextDay')} haptic="selection" onPress={() => shiftDate(1)}>
            <Icon name="chevron.right" color={colors.textSecondary} />
          </PressableScale>
        </View>

        {entries.length === 0 ? (
          <View style={card}>
            <AppText variant="body" tone="secondary">
              {t('nutritionEmpty')}
            </AppText>
          </View>
        ) : (
          NUTRIENT_GROUPS.map((group) => (
            <View key={group} style={{ gap: space.sm }}>
              <AppText variant="title3">{t(GROUP_KEY[group])}</AppText>
              <View style={card}>
                {nutrientsInGroup(group).map((meta, index) => (
                  <NutrientRow
                    key={meta.key}
                    total={byKey.get(meta.key)}
                    label={language === 'de' ? meta.labelDe : meta.labelEn}
                    unit={meta.unit}
                    digits={meta.digits}
                    reference={referenceFor(meta.key, ctx)}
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
              </View>
            </View>
          ))
        )}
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
  total,
  label,
  unit,
  digits,
  reference,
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
  language: 'en' | 'de';
  divider: boolean;
  incompleteLabel: string;
  lowLabel: string;
}) {
  const amount = total?.amount ?? 0;
  const known = (total?.foodsWithValue ?? 0) > 0;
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
      {reference ? <NutrientBar fraction={known ? fraction : 0} over={over} /> : null}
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

const card = {
  backgroundColor: colors.surface,
  borderRadius: radius.card,
  borderCurve: 'continuous' as const,
  padding: space.md,
};
