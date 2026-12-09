import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { getEntry, insertEntry, listMeals, updateEntry } from '@/db/user';
import type { Meal } from '@/db/types';
import { todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import type { NutrientValues } from '@/features/nutrition/nutrients';
import { parseDecimal } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

export default function QuickAddScreen() {
  const params = useLocalSearchParams<{ mealId?: string; date?: string; entryId?: string }>();
  const { t, refresh } = useApp();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealId, setMealId] = useState(params.mealId ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const rows = await listMeals();
      setMeals(rows);
      if (!params.mealId && rows[0]) setMealId(String(rows[0].id));
      if (params.entryId) {
        const entry = await getEntry(Number(params.entryId));
        if (!entry) return;
        setName(entry.name);
        if (entry.values.kcal != null) setKcal(String(Math.round(entry.values.kcal)));
        if (entry.values.protein_g != null) setProtein(String(entry.values.protein_g));
        if (entry.values.carbs_g != null) setCarbs(String(entry.values.carbs_g));
        if (entry.values.fat_g != null) setFat(String(entry.values.fat_g));
        setMealId(String(entry.mealId));
      }
    })();
  }, [params.entryId, params.mealId]);

  async function save() {
    const values: NutrientValues = {};
    const kcalN = put(kcal, values, 'kcal');
    put(protein, values, 'protein_g');
    put(carbs, values, 'carbs_g');
    put(fat, values, 'fat_g');
    if (kcalN == null && values.protein_g == null && values.carbs_g == null && values.fat_g == null) {
      setError(t('atLeastEnergy'));
      return;
    }
    const draft = {
      date: params.date || todayISO(),
      mealId: Number(mealId),
      source: 'quick' as const,
      foodRef: null,
      name: name.trim() || t('quickName'),
      brand: null,
      grams: null,
      amountLabel: null,
      values,
    };
    if (params.entryId) await updateEntry(Number(params.entryId), draft);
    else await insertEntry(draft);
    refresh();
    router.back();
  }

  return (
    <>
      <Stack.Title large>{t('quickAdd')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        <AppText variant="footnote" tone="secondary">
          {t('quickAddHint')}
        </AppText>
        <Labeled label={t('name')} value={name} onChange={setName} />
        <Labeled label={t('kcal')} value={kcal} onChange={setKcal} decimal />
        <Labeled label={t('protein')} value={protein} onChange={setProtein} decimal />
        <Labeled label={t('carbs')} value={carbs} onChange={setCarbs} decimal />
        <Labeled label={t('fat')} value={fat} onChange={setFat} decimal />
        <View style={{ gap: 8 }}>
          {meals.map((meal) => {
            const selected = String(meal.id) === mealId;
            return (
              <PressableScale key={meal.id} haptic="selection" onPress={() => setMealId(String(meal.id))}>
                <View
                  style={{
                    minHeight: 44,
                    justifyContent: 'center',
                    paddingHorizontal: 12,
                    borderRadius: radius.control,
                    borderCurve: 'continuous',
                    backgroundColor: selected ? colors.accent : colors.surface,
                  }}
                >
                  <AppText tone={selected ? 'onAccent' : 'primary'}>{meal.customName || meal.nameKey}</AppText>
                </View>
              </PressableScale>
            );
          })}
        </View>
        {error ? (
          <AppText variant="footnote" tone="move">
            {error}
          </AppText>
        ) : null}
        <Button label={params.entryId ? t('updateEntry') : t('saveEntry')} onPress={() => void save()} />
      </ScrollView>
    </>
  );
}

function put(raw: string, values: NutrientValues, key: keyof NutrientValues): number | null {
  const value = parseDecimal(raw);
  if (value == null) return null;
  values[key] = value;
  return value;
}

function Labeled({
  label,
  value,
  onChange,
  decimal,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  decimal?: boolean;
}) {
  return (
    <View>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={decimal ? 'decimal-pad' : 'default'}
        placeholderTextColor={colors.textTertiary}
        style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: 6 }}
      />
    </View>
  );
}
