import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { searchFoods } from '@/db/food';
import { listFavourites, listRecents, type SavedFood } from '@/db/user';
import type { FoodHit } from '@/db/types';
import { useApp } from '@/features/state';
import { foldSearch } from '@/features/search/normalize';
import { formatNumber } from '@/features/units/convert';
import { Glass } from '@/ui/glass';
import { MacroSplit } from '@/ui/macro-split';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function LogScreen() {
  const { mealId, date } = useLocalSearchParams<{ mealId?: string; date?: string }>();
  const { t, language } = useApp();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<FoodHit[]>([]);
  const [favourites, setFavourites] = useState<SavedFood[]>([]);
  const [recents, setRecents] = useState<SavedFood[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    void Promise.all([listFavourites(), listRecents()]).then(([fav, recent]) => {
      setFavourites(fav);
      setRecents(recent);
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
      <Stack.SearchBar
        placeholder={t('searchPlaceholder')}
        onChangeText={(event) => setQuery(event.nativeEvent.text)}
        autoCapitalize="none"
        hideWhenScrolling={false}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <PressableScale
            haptic="selection"
            onPress={() => router.push({ pathname: '/barcode', params: { mealId: mealId ?? '', date: date ?? '' } })}
            style={{ flex: 1 }}
          >
            <AppText variant="headline" tone="accent">
              {t('barcode')}
            </AppText>
          </PressableScale>
          <PressableScale
            haptic="selection"
            onPress={() => router.push({ pathname: '/quick-add', params: { mealId: mealId ?? '', date: date ?? '' } })}
            style={{ flex: 1 }}
          >
            <AppText variant="headline" tone="accent">
              {t('quickAdd')}
            </AppText>
          </PressableScale>
        </View>

        {!query.trim() ? (
          <Glass>
            <AppText variant="title3">{t('addFood')}</AppText>
            <AppText variant="body" tone="secondary">
              {t('typeToSearch')}
            </AppText>
          </Glass>
        ) : null}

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
        <Section title={t('recent')}>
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

function Section({ title, children, empty }: { title: string; children: ReactNode; empty?: boolean }) {
  if (empty) return null;
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="footnote" tone="secondary">
        {title}
      </AppText>
      {children}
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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headline" numberOfLines={2}>
              {name}
            </AppText>
            {detail ? (
              <AppText variant="caption1" tone="secondary" numberOfLines={1}>
                {detail}
              </AppText>
            ) : null}
          </View>
          <AppText variant="title3">
            {kcal == null ? '' : formatNumber(kcal, 0, language)}
          </AppText>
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
