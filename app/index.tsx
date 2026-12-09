import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function Gate() {
  const { ready, profile, error, retry, t } = useApp();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <ActivityIndicator color={colors.textSecondary} />
        <AppText variant="footnote" tone="secondary">
          {t('loading')}
        </AppText>
      </View>
    );
  }
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.canvas,
          justifyContent: 'flex-end',
          paddingHorizontal: space.lg,
          paddingBottom: space.xxl,
          gap: space.md,
        }}
      >
        <AppText variant="title2">{t('couldNotOpen')}</AppText>
        <AppText variant="footnote" tone="secondary">
          {error}
        </AppText>
        <Button label={t('retry')} onPress={retry} />
      </View>
    );
  }
  if (!profile?.onboarded) return <Redirect href="/onboarding" />;
  return <Redirect href="/(tabs)/today" />;
}
