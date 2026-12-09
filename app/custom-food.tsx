import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { insertCustomFood } from '@/db/user';
import { useApp } from '@/features/state';
import { parseDecimal } from '@/features/units/convert';
import type { NutrientValues } from '@/features/nutrition/nutrients';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function CustomFoodScreen() {
  const params = useLocalSearchParams<{ barcode?: string; name?: string; mealId?: string; date?: string }>();
  const { t, refresh } = useApp();
  const [name, setName] = useState(params.name ?? '');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState(params.barcode ?? '');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugars, setSugars] = useState('');
  const [salt, setSalt] = useState('');
  const [serving, setServing] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const values: NutrientValues = {};
    const kcalN = optional(kcal, values, 'kcal');
    optional(protein, values, 'protein_g');
    optional(carbs, values, 'carbs_g');
    optional(fat, values, 'fat_g');
    optional(fiber, values, 'fiber_g');
    optional(sugars, values, 'sugars_g');
    optional(salt, values, 'salt_g');
    if (!name.trim() || (kcalN == null && values.protein_g == null && values.carbs_g == null && values.fat_g == null)) {
      setError(t('atLeastEnergy'));
      return;
    }
    const id = await insertCustomFood({
      name: name.trim(),
      brand: brand.trim() || null,
      barcode: barcode.trim() || null,
      servingG: parseDecimal(serving),
      per100: values,
    });
    refresh();
    router.replace({
      pathname: '/amount',
      params: { source: 'custom', ref: String(id), mealId: params.mealId ?? '', date: params.date ?? '' },
    });
  }

  return (
    <>
      <Stack.Title large>{t('customFood')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        <AppText variant="footnote" tone="secondary">
          {t('customHint')}
        </AppText>
        <Field label={t('name')} value={name} onChange={setName} />
        <Field label={t('brand')} value={brand} onChange={setBrand} />
        <Field label={t('barcodeOptional')} value={barcode} onChange={setBarcode} keyboard="number-pad" />
        <Field label={t('kcal')} value={kcal} onChange={setKcal} keyboard="decimal-pad" />
        <Field label={t('protein')} value={protein} onChange={setProtein} keyboard="decimal-pad" />
        <Field label={t('carbs')} value={carbs} onChange={setCarbs} keyboard="decimal-pad" />
        <Field label={t('fat')} value={fat} onChange={setFat} keyboard="decimal-pad" />
        <AppText variant="footnote" tone="secondary">
          {t('moreNutrients')}
        </AppText>
        <Field label={t('fiber')} value={fiber} onChange={setFiber} keyboard="decimal-pad" />
        <Field label={t('sugars')} value={sugars} onChange={setSugars} keyboard="decimal-pad" />
        <Field label={t('salt')} value={salt} onChange={setSalt} keyboard="decimal-pad" />
        <Field label={t('gramsPerServing')} value={serving} onChange={setServing} keyboard="decimal-pad" />
        {error ? (
          <AppText variant="footnote" tone="move">
            {error}
          </AppText>
        ) : null}
        <Button label={t('save')} onPress={() => void save()} />
      </ScrollView>
    </>
  );
}

function optional(raw: string, values: NutrientValues, key: keyof NutrientValues): number | null {
  const value = parseDecimal(raw);
  if (value == null) return null;
  values[key] = value;
  return value;
}

function Field({
  label,
  value,
  onChange,
  keyboard = 'default',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  keyboard?: 'default' | 'decimal-pad' | 'number-pad';
}) {
  return (
    <View>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={keyboard}
        placeholderTextColor={colors.textTertiary}
        style={{
          color: colors.textPrimary,
          fontSize: 22,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
          paddingVertical: 8,
        }}
      />
    </View>
  );
}
