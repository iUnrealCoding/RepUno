import { Stack } from 'expo-router';
import { Linking, ScrollView, View } from 'react-native';

import { startupMarks } from '@/features/perf/startup';
import { useApp } from '@/features/state';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

export default function AboutScreen() {
  const { t } = useApp();
  return (
    <>
      <Stack.Title large>{t('about')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <AppText variant="body" tone="secondary">
          {t('aboutLead')}
        </AppText>
        <View style={card}>
          <AppText variant="title3">{t('startupNote')}</AppText>
          {startupMarks().map((mark) => (
            <AppText key={mark.name} variant="footnote" tone="secondary">
              {mark.name} {mark.ms} ms
            </AppText>
          ))}
        </View>
        <View style={card}>
          <AppText variant="title3">{t('dataCredits')}</AppText>
          <AppText variant="footnote" tone="secondary">
            {t('offCredit')}
          </AppText>
          <Link label="openfoodfacts.org" href="https://openfoodfacts.org" />
          <Link label={t('odbl')} href="https://opendatacommons.org/licenses/odbl/1-0/" />
          <Link label={t('dbcl')} href="https://opendatacommons.org/licenses/dbcl/1-0/" />
        </View>
        <View style={card}>
          <AppText variant="footnote" tone="secondary">
            {t('blsCredit')}
          </AppText>
          <Link label={t('ccBy')} href="https://creativecommons.org/licenses/by/4.0/" />
          <Link label="DOI 10.25826/Data20251217-134202-0" href="https://doi.org/10.25826/Data20251217-134202-0" />
        </View>
        <View style={card}>
          <AppText variant="footnote" tone="secondary">
            {t('dgeCredit')}
          </AppText>
        </View>
        <AppText variant="footnote" tone="secondary">
          {t('disclaimer')}
        </AppText>
      </ScrollView>
    </>
  );
}

function Link({ label, href }: { label: string; href: string }) {
  return (
    <PressableScale haptic="selection" onPress={() => void Linking.openURL(href)}>
      <AppText variant="body" tone="accent">
        {label}
      </AppText>
    </PressableScale>
  );
}

const card = {
  backgroundColor: colors.surface,
  borderRadius: radius.card,
  borderCurve: 'continuous' as const,
  padding: space.md,
  gap: space.sm,
};
