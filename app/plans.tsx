import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { MeshBackdrop } from '@/ui/hero';
import { SegmentedControl } from '@/ui/system';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

const ROWS = [
  ['Food log', true, true, true],
  ['Training history', true, true, true],
  ['Analytics', false, true, true],
  ['Coach', false, false, true],
  ['Programs', false, true, true],
] as const;

export default function PlansScreen() {
  const { t } = useApp();
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const prices = cycle === 'yearly' ? ['0', '7', '12'] : ['0', '9', '16'];
  return (
    <>
      <Stack.Title large>{t('plans')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <MeshBackdrop>
          <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>UNOREP</AppText>
          <AppText variant="largeTitle" style={{ color: '#FFFFFF' }}>{t('plans')}</AppText>
          <AppText variant="body" style={{ color: 'rgba(255,255,255,0.8)' }}>{t('insightReady')}</AppText>
        </MeshBackdrop>
        <SegmentedControl
          options={[{ id: 'monthly', label: t('monthly') }, { id: 'yearly', label: t('yearly') }]}
          value={cycle}
          onChange={setCycle}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {['Free', 'Plus', 'Pro'].map((name, index) => (
            <Glass key={name} glow={name === 'Pro' ? '#FA114F' : undefined} style={{ flex: 1, gap: 4 }}>
              <AppText variant="kicker" tone="secondary">{name}</AppText>
              <AppText variant="title2">{prices[index]}</AppText>
              <AppText variant="caption2" tone="tertiary">{cycle === 'yearly' ? t('perYear') : t('perMonth')}</AppText>
            </Glass>
          ))}
        </View>
        <Glass style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row' }}>
            <AppText variant="caption1" style={{ flex: 1.4 }}>{t('included')}</AppText>
            {['Free', 'Plus', 'Pro'].map((name) => <AppText key={name} variant="caption2" style={{ flex: 0.7, textAlign: 'center' }}>{name}</AppText>)}
          </View>
          {ROWS.map((row) => (
            <View key={row[0]} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppText variant="footnote" style={{ flex: 1.4 }}>{row[0]}</AppText>
              {row.slice(1).map((on, index) => (
                <AppText key={index} variant="body" tone={on ? 'exercise' : 'tertiary'} style={{ flex: 0.7, textAlign: 'center' }}>{on ? '✓' : '–'}</AppText>
              ))}
            </View>
          ))}
        </Glass>
        <Button label={t('comingSoon')} onPress={() => undefined} />
      </ScrollView>
    </>
  );
}
