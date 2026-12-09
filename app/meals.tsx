import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { addMeal, deleteMeal, listMeals, renameMeal } from '@/db/user';
import { mealTitle, type Meal } from '@/db/types';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

export default function MealsScreen() {
  const { t, refresh, revision } = useApp();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [nextName, setNextName] = useState('');
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void listMeals().then((rows) => {
      if (cancelled) return;
      setMeals(rows);
      const names: Record<number, string> = {};
      for (const meal of rows) names[meal.id] = mealTitle(meal, t);
      setDrafts(names);
    });
    return () => {
      cancelled = true;
    };
  }, [t, revision]);

  return (
    <>
      <Stack.Title large>{t('meals')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        <AppText variant="footnote" tone="secondary">
          {t('mealsHint')}
        </AppText>
        {meals.map((meal) => (
          <View key={meal.id} style={{ backgroundColor: colors.surface, borderRadius: radius.card, borderCurve: 'continuous', padding: space.md, gap: space.sm }}>
            <TextInput
              value={drafts[meal.id] ?? ''}
              onChangeText={(value) => setDrafts((current) => ({ ...current, [meal.id]: value }))}
              style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '600' }}
            />
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  void renameMeal(meal.id, drafts[meal.id] ?? '').then(() => {
                    refresh();
                  });
                }}
              >
                <AppText tone="accent">{t('save')}</AppText>
              </PressableScale>
              <PressableScale
                haptic="medium"
                onPress={() => {
                  void deleteMeal(meal.id).then((ok) => {
                    setNote(ok ? null : t('cannotDeleteMeal'));
                    refresh();
                  });
                }}
              >
                <AppText tone="secondary">{t('delete')}</AppText>
              </PressableScale>
            </View>
          </View>
        ))}
        <TextInput
          value={nextName}
          onChangeText={setNextName}
          placeholder={t('newMeal')}
          placeholderTextColor={colors.textTertiary}
          style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '600', paddingVertical: 8 }}
        />
        <Button
          label={t('addMeal')}
          onPress={() => {
            if (!nextName.trim()) return;
            void addMeal(nextName.trim()).then(() => {
              setNextName('');
              refresh();
            });
          }}
        />
        {note ? (
          <AppText variant="footnote" tone="move">
            {note}
          </AppText>
        ) : null}
      </ScrollView>
    </>
  );
}
