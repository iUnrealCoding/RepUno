import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';

import { BUNDLED_ARTICLES, type Article, type ArticleCategory } from '@/features/academy/articles';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

function cover(article: Article) {
  if (article.category === 'nutrition') return photos.nutrition;
  if (article.category === 'recovery') return photos.sleep;
  return article.id.includes('overload') ? photos.overload : photos.hypertrophy;
}

export default function AcademyScreen() {
  const { t, language } = useApp();
  const [category, setCategory] = useState<ArticleCategory | 'all'>('all');
  const articles = useMemo(() => readRemoteConfig().articles ?? BUNDLED_ARTICLES, []);
  const shown = articles.filter((article) => category === 'all' || article.category === category);
  const featured = shown[0];
  const rest = shown.slice(1);
  const filters: { id: ArticleCategory | 'all'; label: string }[] = [
    { id: 'all', label: language === 'de' ? 'Alle' : 'All' },
    { id: 'training', label: t('training') },
    { id: 'nutrition', label: t('nutritionCat') },
    { id: 'recovery', label: t('recoveryCat') },
  ];

  return (
    <>
      <Stack.Screen options={{ title: '', headerLargeTitle: false }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="largeTitle">{t('academy')}</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 24 }}>
          {filters.map((filter) => {
            const selected = category === filter.id;
            return (
              <PressableScale key={filter.id} haptic="selection" onPress={() => setCategory(filter.id)}>
                <View style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center', backgroundColor: selected ? '#FFFFFF' : colors.surfaceElevated }}>
                  <AppText variant="footnote" tone={selected ? 'ink' : 'primary'}>{filter.label}</AppText>
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
        {featured ? (
          <PressableScale haptic="selection" onPress={() => router.push({ pathname: '/article', params: { id: featured.id } })}>
            <PhotoCard source={cover(featured)} height={220}>
              <AppText variant="kicker">{featured.category}</AppText>
              <AppText variant="title1">{language === 'de' ? featured.titleDe : featured.titleEn}</AppText>
            </PhotoCard>
          </PressableScale>
        ) : (
          <AppText variant="body" tone="secondary">{t('noResults')}</AppText>
        )}
        {rest.map((article) => (
          <PressableScale key={article.id} haptic="selection" onPress={() => router.push({ pathname: '/article', params: { id: article.id } })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <Image source={cover(article)} style={{ width: 72, height: 72, borderRadius: 14 }} />
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="caption1" tone="secondary">{article.category === 'training' ? t('training') : article.category === 'nutrition' ? t('nutritionCat') : t('recoveryCat')}</AppText>
                <AppText variant="headline">{language === 'de' ? article.titleDe : article.titleEn}</AppText>
              </View>
            </View>
          </PressableScale>
        ))}
      </ScrollView>
    </>
  );
}
