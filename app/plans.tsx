import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { LogoMark } from '@/ui/brand';
import { Glass } from '@/ui/glass';
import { SegmentedControl } from '@/ui/system';
import { AppText } from '@/ui/text';
import { radius, space } from '@/ui/theme';

const FEATURES = ['nutrition', 'history', 'analytics', 'coach', 'programs'] as const;

export default function PlansScreen() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const shift = useSharedValue(0);
  useEffect(() => {
    shift.set(withRepeat(withTiming(1, { duration: 2800 }), -1, true));
  }, [shift]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.45 + shift.get() * 0.55 }));
  const prices = cycle === 'yearly' ? ['€0', '€59.99', '€83.99'] : ['€0', '€6.99', '€9.99'];
  const included: Record<(typeof FEATURES)[number], [boolean, boolean, boolean]> = {
    nutrition: [true, true, true],
    history: [true, true, true],
    analytics: [false, true, true],
    coach: [false, false, true],
    programs: [false, true, true],
  };
  return (
    <>
      <Stack.Screen options={{ headerLargeTitle: false, title: '' }} />
      <View style={{ flex: 1 }}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: insets.bottom + 120, gap: space.md }}>
        <View style={{ borderRadius: radius.card, overflow: 'hidden', minHeight: 168 }}>
          <LinearGradient colors={['#3A0A18', '#070707', '#04302C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, gap: 8, minHeight: 168 }}>
            <Animated.View style={[{ position: 'absolute', right: -20, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: '#FF375F' }, glow]} />
            <LogoMark size={36} />
            <AppText variant="largeTitle" style={{ color: '#FFFFFF' }}>{t('plans')}</AppText>
            <AppText variant="body" style={{ color: 'rgba(255,255,255,0.82)' }}>{t('plansLead')}</AppText>
          </LinearGradient>
        </View>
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
          {FEATURES.map((key) => (
            <View key={key} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppText variant="footnote" style={{ flex: 1.4 }}>{t(key)}</AppText>
              {included[key].map((on, index) => (
                <AppText key={index} variant="body" tone={on ? 'exercise' : 'tertiary'} style={{ flex: 0.7, textAlign: 'center' }}>{on ? '✓' : '–'}</AppText>
              ))}
            </View>
          ))}
        </Glass>
        <Glass style={{ gap: 12 }}>
          <AppText variant="title3">“{t('quoteOne')}”</AppText>
          <AppText variant="caption1" tone="tertiary">{t('quoteOneBy')}</AppText>
          <AppText variant="title3">“{t('quoteTwo')}”</AppText>
          <AppText variant="caption1" tone="tertiary">{t('quoteTwoBy')}</AppText>
        </Glass>
      </ScrollView>
      <View style={{ position: 'absolute', left: space.md, right: space.md, bottom: Math.max(insets.bottom, 12) }}>
        <Button label={t('comingSoon')} onPress={() => undefined} />
        <AppText variant="caption2" tone="tertiary" style={{ textAlign: 'center', marginTop: 6 }}>{t('comingSoonNote')}</AppText>
      </View>
      </View>
    </>
  );
}
