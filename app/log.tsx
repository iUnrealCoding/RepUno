import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { searchFoods } from '@/db/food';
import { listFavourites, listFrequent, listRecents, type SavedFood } from '@/db/user';
import type { FoodHit } from '@/db/types';
import { useApp } from '@/features/state';
import { foldSearch } from '@/features/search/normalize';
import { formatNumber } from '@/features/units/convert';
import { EmptyArt } from '@/ui/brand';
import { Glass } from '@/ui/glass';
import { MacroSplit } from '@/ui/macro-split';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function LogScreen() {
  const { mealId, date } = useLocalSearchParams<{ mealId?: string; date?: string }>();
  const { t, language } = useApp();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<FoodHit[]>([]);
  const [favourites, setFavourites] = useState<SavedFood[]>([]);
  const [recents, setRecents] = useState<SavedFood[]>([]);
  const [frequent, setFrequent] = useState<SavedFood[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    void Promise.all([listFavourites(), listRecents(), listFrequent()]).then(([fav, recent, often]) => {
      setFavourites(fav);
      setRecents(recent);
      setFrequent(often);
    });
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      const current = query.trim();
      if (!current) {
        setHits([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      void searchFoods(current, language)
        .then(setHits)
        .finally(() => setSearching(false));
    }, 180);
    return () => clearTimeout(handle);
  }, [language, query]);

  const needle = foldSearch(query);
  const favShown = favourites.filter((food) => !needle || foldSearch(food.name).includes(needle));
  const recentShown = recents.filter((food) => !needle || foldSearch(food.name).includes(needle));
  const frequentShown = frequent.filter((food) => !needle || foldSearch(food.name).includes(needle));

  function openHit(hit: FoodHit) {
    router.push({
      pathname: '/amount',
      params: { source: hit.source, ref: hit.ref, mealId: mealId ?? '', date: date ?? '' },
    });
  }

  function openSaved(food: SavedFood) {
    router.push({
      pathname: '/amount',
      params: { source: food.source, ref: food.foodRef, mealId: mealId ?? '', date: date ?? '' },
    });
  }

  return (
    <>
      <Stack.Title large>{t('addFood')}</Stack.Title>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.sm }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={colors.textTertiary}
          autoCapitalize="none"
          accessibilityLabel={t('searchPlaceholder')}
          style={{ color: colors.textPrimary, fontSize: 17, minHeight: 48, borderRadius: 16, backgroundColor: colors.surface, paddingHorizontal: 16 }}
        />
      </View>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <ActionTile icon="▦" label={t('barcode')} onPress={() => router.push({ pathname: '/barcode', params: { mealId: mealId ?? '', date: date ?? '' } })} />
          <ActionTile icon="＋" label={t('quickAdd')} onPress={() => router.push({ pathname: '/quick-add', params: { mealId: mealId ?? '', date: date ?? '' } })} />
        </View>

        <Section title={t('favourites')} empty={favShown.length === 0 && !query.trim()}>
          {favShown.map((food) => (
            <FoodLine
              key={`f-${food.source}-${food.foodRef}`}
              name={food.name}
              detail={food.brand}
              kcal={food.kcalPer100}
              language={language}
              onPress={() => openSaved(food)}
            />
          ))}
        </Section>
        <Section title={t('recent')} empty={recentShown.length === 0}>
          {recentShown.map((food) => (
            <FoodLine
              key={`r-${food.source}-${food.foodRef}`}
              name={food.name}
              detail={food.brand}
              kcal={food.kcalPer100}
              language={language}
              onPress={() => openSaved(food)}
            />
          ))}
        </Section>
        <Section title={t('frequent')} empty={frequentShown.length === 0}>
          {frequentShown.map((food) => (
            <FoodLine
              key={`q-${food.foodRef}`}
              name={food.name}
              detail={food.brand}
              kcal={food.kcalPer100}
              language={language}
              onPress={() => openSaved(food)}
            />
          ))}
        </Section>
        {query.trim() ? (
          <Section title={t('results')}>
            {hits.length === 0 && !searching ? (
              <Glass>
                <AppText variant="title3">{t('noResults')}</AppText>
                <AppText variant="body" tone="secondary">
                  {t('typeToSearch')}
                </AppText>
                <PressableScale
                  haptic="selection"
                  onPress={() =>
                    router.push({
                      pathname: '/custom-food',
                      params: { name: query.trim(), mealId: mealId ?? '', date: date ?? '' },
                    })
                  }
                >
                  <AppText variant="body" tone="accent">
                    {t('createFood')}
                  </AppText>
                </PressableScale>
              </Glass>
            ) : (
              hits.map((hit) => (
                <FoodLine
                  key={`${hit.source}-${hit.ref}`}
                  name={hit.name}
                  detail={[hit.brand, sourceLabel(hit.source, t)].filter(Boolean).join(' · ')}
                  kcal={hit.kcalPer100}
                  protein={hit.proteinPer100}
                  carbs={hit.carbsPer100}
                  fat={hit.fatPer100}
                  language={language}
                  onPress={() => openHit(hit)}
                />
              ))
            )}
          </Section>
        ) : null}
      </ScrollView>
    </>
  );
}

function ActionTile({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" accessibilityLabel={label} onPress={onPress} style={{ flex: 1 }}>
      <Glass style={{ minHeight: 96, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <AppText variant="title1" tone="accent">{icon}</AppText>
        <AppText variant="headline" style={{ textAlign: 'center' }}>{label}</AppText>
      </Glass>
    </PressableScale>
  );
}

function Section({ title, children, empty }: { title: string; children: ReactNode; empty?: boolean }) {
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="footnote" tone="secondary">{title}</AppText>
      {empty ? (
        <Glass style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
          <EmptyArt kind="search" />
          <AppText variant="body" tone="secondary">{title}</AppText>
        </Glass>
      ) : children}
    </View>
  );
}

function FoodLine({
  name,
  detail,
  kcal,
  language,
  onPress,
  protein,
  carbs,
  fat,
}: {
  name: string;
  detail?: string | null;
  kcal: number | null;
  language: 'en' | 'de';
  onPress: () => void;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 4 }}>
      <Glass style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="headline">{name.slice(0, 1).toUpperCase()}</AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headline" numberOfLines={2}>{name}</AppText>
            <AppText variant="caption1" tone="secondary">{kcal == null ? '' : `${formatNumber(kcal, 0, language)} kcal`}</AppText>
          </View>
          <AppText variant="title3" tone="tertiary">›</AppText>
        </View>
        <MacroSplit protein={protein ?? 0} carbs={carbs ?? 0} fat={fat ?? 0} height={6} />
      </Glass>
    </PressableScale>
  );
}

function sourceLabel(source: FoodHit['source'], t: (key: 'sourceOff' | 'sourceGeneric' | 'sourceCustom') => string): string {
  if (source === 'off') return t('sourceOff');
  if (source === 'custom') return t('sourceCustom');
  return t('sourceGeneric');
}
