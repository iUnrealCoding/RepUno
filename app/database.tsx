import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { downloadFoodDatabases } from '@/db/food';
import { setSetting } from '@/db/user';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { NutrientBar } from '@/ui/nutrient-bar';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

export default function DatabaseScreen() {
  const { t, foodKind, setFoodKind } = useApp();
  const [phase, setPhase] = useState<'idle' | 'downloading' | 'unpacking' | 'done' | 'error'>('idle');
  const [fraction, setFraction] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  async function download() {
    setPhase('downloading');
    setMessage(null);
    try {
      await downloadFoodDatabases((label, value) => {
        setPhase(label);
        setFraction(value);
      });
      setFoodKind('full');
      setPhase('done');
      await setSetting('food_prompt_dismissed', '1');
    } catch (cause) {
      setPhase('error');
      setMessage(cause instanceof Error ? cause.message : t('downloadFailed'));
    }
  }

  return (
    <>
      <Stack.Title large>{t('database')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.card, borderCurve: 'continuous', padding: space.md, gap: space.sm }}>
          <AppText variant="headline">{foodKind === 'full' ? t('dbFull') : t('dbSample')}</AppText>
          <AppText variant="body" tone="secondary">
            {t('downloadBody')}
          </AppText>
        </View>
        {phase === 'downloading' || phase === 'unpacking' ? (
          <View style={{ gap: space.sm }}>
            <AppText variant="footnote" tone="secondary">
              {phase === 'unpacking' ? t('unpacking') : t('downloading')}
            </AppText>
            <NutrientBar fraction={fraction} over={false} />
          </View>
        ) : null}
        {message ? (
          <AppText variant="footnote" tone="move">
            {message}
          </AppText>
        ) : null}
        {foodKind !== 'full' ? <Button label={phase === 'error' ? t('retry') : t('download')} onPress={() => void download()} /> : null}
        <AppText variant="caption1" tone="tertiary">
          {t('disclaimer')}
        </AppText>
      </ScrollView>
    </>
  );
}
