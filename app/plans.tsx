import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { readRemoteConfig } from '@/features/remote/sync';
import { supabase } from '@/features/supabase/client';
import { Glass } from '@/ui/glass';
import { Badge } from '@/ui/system';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

const TIERS = [
  { id: 'free', name: 'Free', detail: 'Log, library, history, basic nutrition.' },
  { id: 'plus', name: 'Plus', detail: 'Analytics and planning. Not for sale yet.' },
  { id: 'pro', name: 'Pro', detail: 'Coach and deeper analytics. Not for sale yet.' },
];

export default function PlansScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const config = readRemoteConfig();
  const [tier, setTier] = useState('free');
  useEffect(() => {
    if (!auth.session) return;
    void supabase().functions.invoke('entitlement-check').then(({ data }) => {
      if (data && typeof data === 'object' && typeof (data as { tier?: unknown }).tier === 'string') {
        setTier((data as { tier: string }).tier);
      }
    });
  }, [auth.session]);
  return (
    <>
      <Stack.Title large>{t('plans')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <Glass>
          <AppText variant="footnote" tone="secondary">{t('currentPlan')}</AppText>
          <AppText variant="title3">{tier}</AppText>
        </Glass>
        {TIERS.map((plan) => (
          <Glass key={plan.id} glow={plan.id === 'pro' ? '#FA114F' : plan.id === tier ? '#1EE4E1' : undefined} style={{ gap: space.sm }}>
            <Badge label={plan.id === tier ? t('currentPlan') : plan.name} />
            <AppText variant="title1">{plan.name}</AppText>
            <AppText variant="body" tone="secondary">{plan.detail}</AppText>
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
