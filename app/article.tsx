import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { BUNDLED_ARTICLES } from '@/features/academy/articles';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, language } = useApp();
  const article = useMemo(() => {
    const list = readRemoteConfig().articles ?? BUNDLED_ARTICLES;
    return list.find((item) => item.id === id) ?? null;
  }, [id]);
  const body = article ? (language === 'de' ? article.bodyDe : article.bodyEn) : '';
  const sentences = body.replace(/\. /g, '.\n').split('\n').map((line) => line.trim()).filter(Boolean);

  return (
    <>
      <Stack.Title large>{article ? (language === 'de' ? article.titleDe : article.titleEn) : t('academy')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('academy')} title={article ? (language === 'de' ? article.titleDe : article.titleEn) : t('academy')} />
        {article ? (
          <>
            <View style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,55,95,0.18)' }}>
              <AppText variant="caption1" tone="accent">{Math.max(1, Math.round(body.split(/\s+/).length / 180))} min</AppText>
            </View>
            <Glass glow="#FA114F">
              <AppText variant="title2" style={{ lineHeight: 30 }}>{sentences[0]}</AppText>
            </Glass>
            {sentences.slice(1).map((sentence) => (
              <AppText key={sentence} variant="title3" style={{ lineHeight: 28, color: colors.textSecondary }}>{sentence}</AppText>
            ))}
          </>
        ) : (
          <AppText variant="body" tone="secondary">
            {t('noResults')}
          </AppText>
        )}
      </ScrollView>
    </>
  );
}
