import { Stack, router } from 'expo-router';
import { ScrollView } from 'react-native';

import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function HomeScreen() {
  const { t } = useApp();
  return (
    <>
      <Stack.Title large>{t('home')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        <AppText variant="body" tone="secondary">
          UnoRep
        </AppText>
        <Glass>
          <Link label={t('nutrition')} onPress={() => router.push('/(tabs)/nutrition')} />
          <Link label={t('train')} onPress={() => router.push('/(tabs)/train')} />
          <Link label={t('progress')} onPress={() => router.push('/(tabs)/progress')} />
          <Link label={t('profile')} onPress={() => router.push('/(tabs)/profile')} />
        </Glass>
      </ScrollView>
    </>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 8 }}>
      <AppText variant="body">{label}</AppText>
    </PressableScale>
  );
}
