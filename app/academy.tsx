import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BUNDLED_ARTICLES, type ArticleCategory } from '@/features/academy/articles';
import { readRemoteConfig } from '@/features/remote/sync';
import { useApp } from '@/features/state';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function AcademyScreen() {
  const { t, language } = useApp();
  const [category, setCategory] = useState<ArticleCategory | 'all'>('all');
  const articles = useMemo(() => readRemoteConfig().articles ?? BUNDLED_ARTICLES, []);
  const shown = articles.filter((article) => category === 'all' || article.category === category);
  const filters: { id: ArticleCategory | 'all'; label: string }[] = [
    { id: 'all', label: language === 'de' ? 'Alle' : 'All' },
    { id: 'training', label: t('training') },
    { id: 'nutrition', label: t('nutritionCat') },
    { id: 'recovery', label: t('recoveryCat') },
  ];

  return (
    <>
      <Stack.Title large>{t('academy')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('academy')} title={t('academy')} detail={t('insightProtein')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {filters.map((filter) => (
            <PressableScale key={filter.id} haptic="selection" onPress={() => setCategory(filter.id)}>
              <View style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center', backgroundColor: category === filter.id ? colors.accent : colors.surfaceElevated }}>
                <AppText variant="footnote" tone={category === filter.id ? 'onAccent' : 'primary'}>
                  {filter.label}
                </AppText>
              </View>
            </PressableScale>
          ))}
        </ScrollView>
        {shown.length === 0 ? (
          <AppText variant="body" tone="secondary">
            {t('noResults')}
          </AppText>
        ) : null}
        {shown.map((article) => (
          <PressableScale key={article.id} haptic="selection" onPress={() => router.push({ pathname: '/article', params: { id: article.id } })}>
            <Glass>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppText variant="title3">{article.category === 'training' ? '🏋️' : article.category === 'nutrition' ? '🥗' : '🌙'}</AppText>
                <View style={{ flex: 1 }}>
                  <AppText variant="caption1" tone="secondary">
                    {article.category === 'training' ? t('training') : article.category === 'nutrition' ? t('nutritionCat') : t('recoveryCat')}
                  </AppText>
                  <AppText variant="headline">{language === 'de' ? article.titleDe : article.titleEn}</AppText>
                </View>
                <AppText variant="title3" tone="tertiary">›</AppText>
              </View>
            </Glass>
          </PressableScale>
        ))}
      </ScrollView>
    </>
  );
}
