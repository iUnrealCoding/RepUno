import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Heart, Minus, Plus } from 'lucide-react-native';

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
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
import { SegmentedControl } from '@/ui/system';
import { AppText } from '@/ui/text';
import { colors, rings, space } from '@/ui/theme';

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
          title: '',
          headerLargeTitle: false,
          headerRight: () => (
            <PressableScale haptic="selection" accessibilityLabel={favourite ? t('unfavourite') : t('favourite')} onPress={() => void toggleFav()}>
              <Heart color="#FFFFFF" size={22} fill={favourite ? '#FFFFFF' : 'transparent'} strokeWidth={1.75} />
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
          <SegmentedControl
            options={[{ id: 'raw' as const, label: t('raw') }, { id: 'cooked' as const, label: t('cooked') }]}
            value={cook === 'raw' ? 'raw' : 'cooked'}
            onChange={(next) => {
              const food = next === 'raw' ? raws[0] : cooked[0];
              if (food) void selectFood(food);
            }}
          />
        ) : null}
        {cook === 'cooked' && cooked.length > 1 ? (
          <SegmentedControl
            options={cooked.map((food) => ({ id: food.ref, label: preparationOf(food.name)?.id ?? food.name }))}
            value={active?.ref ?? ''}
            onChange={(id) => {
              const food = cooked.find((item) => item.ref === id);
              if (food) void selectFood(food);
            }}
          />
        ) : null}

        <PhotoCard source={photos.nutrition} height={200}>
          <AppText variant="kicker">{active?.brand ?? t('amount')}</AppText>
          <AppText variant="title1">{active?.name ?? t('amount')}</AppText>
        </PhotoCard>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 28, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.raised, padding: 8, gap: 8 }}>
          <PressableScale haptic="selection" accessibilityLabel="−" onPress={() => setAmount(String(Math.max(0, (Number(amount) || 0) - 10)))} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
            <Minus color="#FFFFFF" size={22} strokeWidth={1.75} />
          </PressableScale>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              accessibilityLabel={t('grams')}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              style={{ color: '#FFFFFF', fontSize: 34, textAlign: 'center', width: '100%', height: 44 }}
            />
            <AppText variant="caption2" tone="secondary">g</AppText>
          </View>
          <PressableScale haptic="selection" accessibilityLabel="+" onPress={() => setAmount(String((Number(amount) || 0) + 10))} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
            <Plus color="#FFFFFF" size={22} strokeWidth={1.75} />
          </PressableScale>
        </View>
        <SegmentedControl
          options={[{ id: 'grams' as const, label: t('grams') }, { id: 'serving' as const, label: t('serving') }, { id: 'piece' as const, label: t('piece') }]}
          value={mode}
          onChange={setMode}
        />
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
          <Glass style={{ gap: space.md, alignItems: 'center' }}>
            <FoodArc kcal={preview.kcal ?? 0} />
            <View style={{ alignSelf: 'stretch', gap: 10 }}>
              <MacroBar label={t('protein')} color={rings.protein} amount={preview.protein_g ?? 0} />
              <MacroBar label={t('carbs')} color={rings.carbs} amount={preview.carbs_g ?? 0} />
              <MacroBar label={t('fat')} color={rings.fat} amount={preview.fat_g ?? 0} />
            </View>
          </Glass>
        ) : null}
        {meals.length > 0 ? (
          <SegmentedControl
            options={meals.map((meal) => ({ id: String(meal.id), label: mealTitle(meal, t) }))}
            value={mealId}
            onChange={setMealId}
          />
        ) : null}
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

function FoodArc({ kcal }: { kcal: number }) {
  const size = 168;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const filled = arc * Math.max(0, Math.min(kcal / 600, 1));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" rotation={135} origin={`${size / 2}, ${size / 2}`} />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FA114F" strokeWidth={stroke} fill="none" strokeDasharray={`${filled} ${c}`} strokeLinecap="round" rotation={135} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <AppText variant="metricM">{Math.round(kcal)}</AppText>
        <AppText variant="caption1" tone="secondary">kcal</AppText>
      </View>
    </View>
  );
}

function MacroBar({ label, color, amount }: { label: string; color: string; amount: number }) {
  const width = Math.max(0, Math.min(amount / 40, 1));
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="caption1" tone="secondary">{label}</AppText>
        <AppText variant="caption1">{Math.round(amount)} g</AppText>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' }}>
        <View style={{ width: `${width * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
      </View>
    </View>
  );
}

function amountLabel(mode: Mode, amount: string, language: 'en' | 'de'): string {
  const pretty = amount.replace('.', language === 'de' ? ',' : '.');
  if (mode === 'grams') return `${pretty} g`;
  if (mode === 'serving') return `${pretty}×`;
  return `${pretty}×`;
}
