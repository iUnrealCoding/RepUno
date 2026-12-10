import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { useApp } from '@/features/state';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function ProgressScreen() {
  const { t } = useApp();
  return (
    <>
      <Stack.Title large>{t('progress')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.md }}>
        <AppText variant="body" tone="secondary">
          {t('progress')}
        </AppText>
      </ScrollView>
    </>
  );
}
