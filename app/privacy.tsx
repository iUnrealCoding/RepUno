import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { LEGAL } from '@/features/legal/copy';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { SegmentedControl } from '@/ui/system';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function PrivacyScreen() {
  const { t, language } = useApp();
  const [section, setSection] = useState<'privacy' | 'terms'>('privacy');
  const remote = readRemoteConfig();
  const bundled = LEGAL[language];
  const body = section === 'privacy'
    ? remote.legalPrivacy || bundled.privacy
    : remote.legalTerms || bundled.terms;
  return (
    <>
      <Stack.Title large>{t('privacy')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}>
        <SegmentedControl
          options={[{ id: 'privacy', label: t('privacy') }, { id: 'terms', label: t('terms') }]}
          value={section}
          onChange={setSection}
        />
        <Glass style={{ gap: space.md }}>
          {body.split('\n\n').map((paragraph) => (
            <AppText key={paragraph.slice(0, 24)} variant="body">{paragraph}</AppText>
          ))}
        </Glass>
      </ScrollView>
    </>
  );
}
