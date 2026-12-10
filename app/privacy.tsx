import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function PrivacyScreen() {
  const { t } = useApp();
  return (
    <>
      <Stack.Title large>{t('privacy')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="body">{t('privacyBody')}</AppText>
        </Glass>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('photos')}</AppText>
          <AppText variant="body" tone="secondary">
            {t('privacyPhotos')}
          </AppText>
        </Glass>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('backup')}</AppText>
          <AppText variant="body" tone="secondary">
            {t('privacyBackup')}
          </AppText>
        </Glass>
      </ScrollView>
    </>
  );
}
