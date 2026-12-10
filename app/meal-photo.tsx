import { Image } from 'expo-image';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { addMealPhoto } from '@/db/diary';
import { insertEntry, listMeals } from '@/db/user';
import { parseCoachResult, type CoachResult } from '@/features/ai/structured';
import { useAuth } from '@/features/auth/session';
import { todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function MealPhotoScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date || todayISO();
  const { t, refresh } = useApp();
  const auth = useAuth();
  const [path, setPath] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<CoachResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pick() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('photoDenied'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
    if (picked.canceled || !picked.assets[0]) return;
    const folder = new Directory(Paths.document, 'meal-photos');
    if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
    const dest = new File(folder, `${Date.now()}.jpg`);
    await new File(picked.assets[0].uri).copy(dest);
    setPath(dest.uri);
    setEstimate(null);
  }

  async function estimateMeal() {
    if (!path) return;
    if (!auth.session) {
      setError(t('signInRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    const data = await new File(path).base64();
    const { data: result, error: invokeError } = await supabase().functions.invoke('ai-coach', {
      body: { mode: 'meal', message: 'Estimate this meal.', image: { mime: 'image/jpeg', data } },
    });
    setBusy(false);
    if (invokeError) {
      setError(invokeError.message);
      return;
    }
    const parsed = parseCoachResult(result);
    setEstimate(parsed);
    await addMealPhoto(date, null, path, parsed.reply, JSON.stringify(parsed));
  }

  async function logEstimate() {
    if (!estimate || !path) return;
    const meals = await listMeals();
    const mealId = meals[0]?.id;
    if (!mealId || estimate.estimateKcal <= 0) return;
    await insertEntry({
      date,
      mealId,
      source: 'quick',
      foodRef: null,
      name: estimate.estimateName || t('mealPhoto'),
      brand: null,
      grams: null,
      amountLabel: t('estimate'),
      values: {
        kcal: estimate.estimateKcal,
        protein_g: estimate.estimateProteinG,
        carbs_g: estimate.estimateCarbsG,
        fat_g: estimate.estimateFatG,
      },
    });
    refresh();
    setError(null);
  }

  return (
    <>
      <Stack.Title large>{t('mealPhoto')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="footnote" tone="secondary">{t('mealPhotoNote')}</AppText>
        {path ? <Image source={{ uri: path }} cachePolicy="memory-disk" style={{ height: 220, borderRadius: 16 }} contentFit="cover" /> : null}
        <Button label={t('choosePhoto')} onPress={() => void pick()} />
        <Button label={busy ? t('loading') : t('estimateMeal')} variant="secondary" onPress={() => void estimateMeal()} />
        {estimate ? (
          <Glass style={{ gap: space.sm }}>
            <AppText variant="body">{estimate.reply || estimate.estimateName}</AppText>
            <AppText variant="footnote" tone="secondary">{Math.round(estimate.estimateKcal)} kcal</AppText>
            <Button label={t('logEstimate')} onPress={() => void logEstimate()} />
          </Glass>
        ) : null}
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
      </ScrollView>
    </>
  );
}
