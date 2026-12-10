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
  const prices = cycle === 'yearly' ? ['€0', '€59.99', '€83.99'] : ['€0', '€6.99', '€9.99'];
  return (
    <>
      <Stack.Title large>{t('plans')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <MeshBackdrop>
          <AppText variant="kicker" style={{ color: 'rgba(255,255,255,0.72)' }}>UNOREP</AppText>
          <AppText variant="largeTitle" style={{ color: '#FFFFFF' }}>{t('plans')}</AppText>
          <AppText variant="body" style={{ color: 'rgba(255,255,255,0.8)' }}>{t('plansLead')}</AppText>
        </MeshBackdrop>
        <SegmentedControl
          options={[{ id: 'monthly', label: t('monthly') }, { id: 'yearly', label: t('yearly') }]}
          value={cycle}
          onChange={setCycle}
        />
        <View style={{ gap: 8 }}>
          {['Free', 'Plus', 'Pro'].map((name, index) => (
            <Glass key={name} glow={name === 'Pro' ? '#FA114F' : undefined} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="title2">{name}</AppText>
                {name !== 'Free' && cycle === 'yearly' ? <AppText variant="caption1" tone="accent">{t('save30')}</AppText> : null}
              </View>
              <AppText variant="title1">{prices[index]}<AppText variant="footnote" tone="secondary"> {cycle === 'yearly' ? t('perYear') : t('perMonth')}</AppText></AppText>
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
