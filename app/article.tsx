import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { BUNDLED_ARTICLES, type Article } from '@/features/academy/articles';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { PhotoCard, photos } from '@/ui/photo';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

function cover(article: Article) {
  if (article.category === 'nutrition') return photos.nutrition;
  if (article.category === 'recovery') return photos.sleep;
  return photos.hypertrophy;
}

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, language } = useApp();
  const article = useMemo(() => {
    const list = readRemoteConfig().articles ?? BUNDLED_ARTICLES;
    return list.find((item) => item.id === id) ?? null;
  }, [id]);
  const body = article ? (language === 'de' ? article.bodyDe : article.bodyEn) : '';
  const sentences = body.replace(/\. /g, '.\n').split('\n').map((line) => line.trim()).filter(Boolean);
  const title = article ? (language === 'de' ? article.titleDe : article.titleEn) : t('academy');

  return (
    <>
      <Stack.Screen options={{ title: '', headerLargeTitle: false, headerTransparent: true }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: space.xxl }}>
        <PhotoCard source={article ? cover(article) : photos.hypertrophy} height={360} radius={0}>
          <AppText variant="kicker">{article?.category ?? t('academy')}</AppText>
          <AppText variant="title1">{title}</AppText>
        </PhotoCard>
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.lg }}>
          {article ? (
            <>
              <AppText variant="caption1" tone="tertiary">{Math.max(1, Math.round(body.split(/\s+/).length / 180))} min</AppText>
              {sentences[0] ? (
                <View style={{ borderLeftWidth: 2, borderLeftColor: 'rgba(255,255,255,0.28)', paddingLeft: 16 }}>
                  <AppText variant="title3">{sentences[0]}</AppText>
                </View>
              ) : null}
              {sentences.slice(1).map((sentence) => (
                <AppText key={sentence} variant="body" style={{ lineHeight: 26, color: colors.textSecondary }}>{sentence}</AppText>
              ))}
            </>
          ) : (
            <AppText variant="body" tone="secondary">{t('noResults')}</AppText>
          )}
        </View>
      </ScrollView>
    </>
  );
}
