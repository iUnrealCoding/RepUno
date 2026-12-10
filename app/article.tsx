import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView } from 'react-native';

import { BUNDLED_ARTICLES } from '@/features/academy/articles';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, language } = useApp();
  const article = useMemo(() => {
    const list = readRemoteConfig().articles ?? BUNDLED_ARTICLES;
    return list.find((item) => item.id === id) ?? null;
  }, [id]);

  return (
    <>
      <Stack.Title large>{article ? (language === 'de' ? article.titleDe : article.titleEn) : t('academy')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('academy')} title={article ? (language === 'de' ? article.titleDe : article.titleEn) : t('academy')} />
        {article ? (
          <AppText variant="body">{language === 'de' ? article.bodyDe : article.bodyEn}</AppText>
        ) : (
          <AppText variant="body" tone="secondary">
            {t('noResults')}
          </AppText>
        )}
      </ScrollView>
    </>
  );
}
