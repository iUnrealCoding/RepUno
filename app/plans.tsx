import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { useApp } from '@/features/state';
import { readRemoteConfig } from '@/features/remote/sync';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

const TIERS = [
  { id: 'free', name: 'Free', detail: 'Log, library, history, basic nutrition.' },
  { id: 'plus', name: 'Plus', detail: 'Analytics and planning. Not for sale yet.' },
  { id: 'pro', name: 'Pro', detail: 'Coach and deeper analytics. Not for sale yet.' },
];

export default function PlansScreen() {
  const { t } = useApp();
  const config = readRemoteConfig();
  return (
    <>
      <Stack.Title large>{t('plans')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        {TIERS.map((tier) => (
          <Glass key={tier.id}>
            <AppText variant="headline">{tier.name}</AppText>
            <AppText variant="body" tone="secondary">{tier.detail}</AppText>
          </Glass>
        ))}
        <Glass>
          <AppText variant="title3">{t('comingSoon')}</AppText>
          <AppText variant="footnote" tone="secondary">
            {config.purchasesEnabled ? config.checkoutUrl || t('comingSoon') : t('comingSoon')}
          </AppText>
        </Glass>
      </ScrollView>
    </>
  );
}
