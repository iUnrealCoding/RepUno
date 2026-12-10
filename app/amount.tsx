import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { loadFood, relatedFoods } from '@/db/food';
import { getEntry, insertEntry, isFavourite, listMeals, setFavourite, touchRecent, updateEntry } from '@/db/user';
import { mealTitle, type CatalogSource, type FoodDetail, type Meal } from '@/db/types';
import { preparationOf } from '@/features/food/prep';
import { useApp } from '@/features/state';
import { scalePer100 } from '@/features/nutrition/nutrients';
import { formatNumber, parseDecimal } from '@/features/units/convert';
import { todayISO } from '@/features/dates';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { MeshBackdrop } from '@/ui/hero';
import { GlowRing } from '@/ui/glow-ring';
import { MacroSplit } from '@/ui/macro-split';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, rings, space } from '@/ui/theme';

type Mode = 'grams' | 'serving' | 'piece';

export default function AmountScreen() {
  const params = useLocalSearchParams<{
    source?: string;
    ref?: string;
    mealId?: string;
    date?: string;
    entryId?: string;
  }>();
  const { t, language, refresh } = useApp();
  const source = (params.source ?? 'off') as CatalogSource;
  const ref = params.ref ?? '';
  const [detail, setDetail] = useState<FoodDetail | null>(null);
  const [family, setFamily] = useState<FoodDetail[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealId, setMealId] = useState(params.mealId ?? '');
  const [amount, setAmount] = useState('100');
  const [mode, setMode] = useState<Mode>('grams');
  const [perServing, setPerServing] = useState('');
  const [favourite, setFav] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cook, setCook] = useState<'raw' | 'cooked' | 'listed'>('listed');

  useEffect(() => {
    void (async () => {
      const [food, mealRows, starred] = await Promise.all([
        loadFood(source, ref, language),
        listMeals(),
        isFavourite(source, ref),
      ]);
      setDetail(food);
      setMeals(mealRows);
      setFav(starred);
      if (!params.mealId && mealRows[0]) setMealId(String(mealRows[0].id));
      if (food?.servingG) setPerServing(String(food.servingG));
      if (food) {
        const related = await relatedFoods(food, language);
        setFamily(related);
        const prep = preparationOf(food.name);
        setCook(prep?.raw ? 'raw' : prep ? 'cooked' : 'listed');
      }
      if (params.entryId) {
        const entry = await getEntry(Number(params.entryId));
        if (entry?.grams) setAmount(String(entry.grams));
        if (entry) setMealId(String(entry.mealId));
        setMode('grams');
      }
    })();
  }, [language, params.entryId, params.mealId, ref, source]);

  const raws = family.filter((food) => preparationOf(food.name)?.raw);
  const cooked = family.filter((food) => {
    const prep = preparationOf(food.name);
    return prep != null && !prep.raw;
  });
  const showSwitch = raws.length > 0 && cooked.length > 0;
  const active = detail;

  const grams = useMemo(() => {
    const count = parseDecimal(amount);
    if (count == null || count < 0) return null;
    if (mode === 'grams') return count;
    const each = parseDecimal(perServing) ?? active?.servingG ?? null;
    if (each == null || each <= 0) return null;
    return count * each;
  }, [active?.servingG, amount, mode, perServing]);

  const preview = active && grams != null ? scalePer100(active.per100, grams) : null;

  async function selectFood(food: FoodDetail) {
    setDetail(food);
    const prep = preparationOf(food.name);
    setCook(prep?.raw ? 'raw' : prep ? 'cooked' : 'listed');
    if (food.servingG) setPerServing(String(food.servingG));
  }

  async function save() {
    if (!active || grams == null || grams <= 0 || !preview) {
      setError(t('required'));
      return;
    }
    const draft = {
      date: params.date || todayISO(),
      mealId: Number(mealId),
      source: active.source,
      foodRef: active.ref,
      name: active.name,
      brand: active.brand,
      grams,
      amountLabel: amountLabel(mode, amount, language),
      values: preview,
    };
    if (params.entryId) await updateEntry(Number(params.entryId), draft);
    else await insertEntry(draft);
    await touchRecent({
      source: active.source,
      foodRef: active.ref,
      name: active.name,
      brand: active.brand,
      kcalPer100: active.kcalPer100,
    });
    refresh();
    router.dismissTo('/(tabs)/nutrition');
  }

  async function toggleFav() {
    if (!active) return;
    const next = !favourite;
    setFav(next);
    await setFavourite(
      {
        source: active.source,
        foodRef: active.ref,
        name: active.name,
        brand: active.brand,
        kcalPer100: active.kcalPer100,
      },
      next,
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: active?.name ?? t('amount'),
          headerLargeTitle: true,
          headerRight: () => (
            <PressableScale haptic="selection" accessibilityLabel={favourite ? t('unfavourite') : t('favourite')} onPress={() => void toggleFav()}>
              <AppText variant="title2" tone="accent">{favourite ? '♥' : '♡'}</AppText>
            </PressableScale>
          ),
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        {active?.brand ? (
          <AppText variant="subheadline" tone="secondary">
            {active.brand}
          </AppText>
        ) : null}
        {showSwitch ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={t('raw')} selected={cook === 'raw'} onPress={() => raws[0] && void selectFood(raws[0])} />
            <Chip
              label={t('cooked')}
              selected={cook === 'cooked'}
              onPress={() => cooked[0] && void selectFood(cooked[0])}
            />
          </View>
        ) : null}
        {cook === 'cooked' && cooked.length > 1 ? (
          <View style={{ gap: space.sm }}>
            <AppText variant="footnote" tone="secondary">
              {t('method')}
            </AppText>
            {cooked.map((food) => (
              <Chip
                key={food.ref}
                label={preparationOf(food.name)?.id ?? food.name}
                selected={food.ref === active?.ref}
                onPress={() => void selectFood(food)}
              />
            ))}
          </View>
        ) : null}

        <MeshBackdrop>
          <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>{active?.brand ?? t('amount')}</AppText>
          <AppText variant="title1" style={{ color: '#FFFFFF' }}>{active?.name ?? t('amount')}</AppText>
        </MeshBackdrop>
        <AppText variant="kicker" tone="secondary">{t('grams')}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PressableScale
            haptic="selection"
            accessibilityLabel="−"
            onPress={() => setAmount(String(Math.max(0, (Number(amount) || 0) - 10)))}
            style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}
          >
            <AppText variant="title1">−</AppText>
          </PressableScale>
          <View style={{ flex: 1, height: 72, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              accessibilityLabel={t('grams')}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              style={{ color: '#FFFFFF', fontSize: 40, fontWeight: '700', textAlign: 'center', width: '100%', height: 52 }}
            />
            <AppText variant="caption2" tone="secondary">g</AppText>
          </View>
          <PressableScale
            haptic="selection"
            accessibilityLabel="+"
            onPress={() => setAmount(String((Number(amount) || 0) + 10))}
            style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
          >
            <AppText variant="title1" tone="onAccent">+</AppText>
          </PressableScale>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label={t('grams')} selected={mode === 'grams'} onPress={() => setMode('grams')} />
          <Chip label={t('serving')} selected={mode === 'serving'} onPress={() => setMode('serving')} />
          <Chip label={t('piece')} selected={mode === 'piece'} onPress={() => setMode('piece')} />
        </View>
        {mode !== 'grams' ? (
          <View>
            <AppText variant="footnote" tone="secondary">
              {mode === 'serving' ? t('gramsPerServing') : t('gramsPerPiece')}
            </AppText>
            <TextInput
              value={perServing}
              onChangeText={setPerServing}
              keyboardType="decimal-pad"
              placeholderTextColor={colors.textTertiary}
              style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            />
          </View>
        ) : null}

        {preview ? (
          <Glass style={{ gap: space.md, alignItems: 'stretch', width: '100%' }}>
            <View style={{ alignItems: 'center' }}>
              <GlowRing progress={Math.min(1, (preview.kcal ?? 0) / 600)} color={rings.calories} size={120} stroke={12} label={t('calories')}>
                <AppText variant="title3">{formatNumber(preview.kcal ?? 0, 0, language)}</AppText>
              </GlowRing>
            </View>
            <MacroSplit protein={preview.protein_g ?? 0} carbs={preview.carbs_g ?? 0} fat={preview.fat_g ?? 0} height={10} />
            <View style={{ flexDirection: 'row', width: '100%' }}>
              <MacroFigure label={t('protein')} value={formatNumber(preview.protein_g ?? 0, 1, language)} color={rings.protein} />
              <MacroFigure label={t('carbs')} value={formatNumber(preview.carbs_g ?? 0, 1, language)} color={rings.carbs} />
              <MacroFigure label={t('fat')} value={formatNumber(preview.fat_g ?? 0, 1, language)} color={rings.fat} />
            </View>
            <Line label={t('calories')} value={`${formatNumber(preview.kcal ?? 0, 0, language)} ${t('kcal')}`} />
          </Glass>
        ) : null}

        <AppText variant="footnote" tone="secondary">
          {t('meals')}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {meals.map((meal) => (
            <Chip
              key={meal.id}
              label={mealTitle(meal, t)}
              selected={String(meal.id) === mealId}
              onPress={() => setMealId(String(meal.id))}
            />
          ))}
        </View>
        {error ? (
          <AppText variant="footnote" tone="move">
            {error}
          </AppText>
        ) : null}
        <Button label={params.entryId ? t('updateEntry') : `${t('saveEntry')} · ${formatNumber(preview?.kcal ?? 0, 0, language)} ${t('kcal')}`} onPress={() => void save()} />
      </ScrollView>
    </>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} style={{ flexGrow: 1 }}>
      <View
        style={{
          minHeight: 44,
          borderRadius: radius.control,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 12,
          backgroundColor: selected ? colors.accent : colors.surface,
        }}
      >
        <AppText variant="subheadline" tone={selected ? 'onAccent' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}

function MacroFigure({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ alignItems: 'flex-start', gap: 2, flex: 1 }}>
      <View style={{ width: 18, height: 4, borderRadius: 99, backgroundColor: color }} />
      <AppText variant="title3">{value}</AppText>
      <AppText variant="caption1" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <AppText variant="body" tone="secondary">
        {label}
      </AppText>
      <AppText variant="body">{value}</AppText>
    </View>
  );
}

function amountLabel(mode: Mode, amount: string, language: 'en' | 'de'): string {
  const pretty = amount.replace('.', language === 'de' ? ',' : '.');
  if (mode === 'grams') return `${pretty} g`;
  if (mode === 'serving') return `${pretty}×`;
  return `${pretty}×`;
}
