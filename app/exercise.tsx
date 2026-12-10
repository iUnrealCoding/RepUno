import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { mediaUrl, saveMediaUrl } from '@/db/media';
import { bestE1rm, exerciseHistory, listCustomExercises, type CustomExercise, type TrainSet } from '@/db/train';
import { useAuth } from '@/features/auth/session';
import { supabase } from '@/features/supabase/client';
import { ExerciseDemo } from '@/ui/exercise-demo';
import { exerciseTitle } from '@/features/train/catalog';
import { e1rm } from '@/features/train/e1rm';
import { useApp } from '@/features/state';
import { formatNumber } from '@/features/units/convert';
import { Glass } from '@/ui/glass';
import { LineChart } from '@/ui/line-chart';
import { MuscleMap } from '@/ui/muscle-map';
import { PhotoCard, photos } from '@/ui/photo';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function ExerciseScreen() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const exerciseKey = key ?? '';
  const { t, language } = useApp();
  const auth = useAuth();
  const [demo, setDemo] = useState<string | null>(null);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const [history, setHistory] = useState<{ finishedAt: number; sets: TrainSet[] }[]>([]);

  useEffect(() => {
    void (async () => {
      if (auth.session) {
        const { data } = await supabase().from('exercise_media').select('media_url').eq('exercise_id', exerciseKey).maybeSingle();
        if (data?.media_url) {
          await saveMediaUrl(exerciseKey, data.media_url);
          setDemo(data.media_url);
          return;
        }
      }
      setDemo(await mediaUrl(exerciseKey));
    })();
  }, [auth.session, exerciseKey]);

  useEffect(() => {
    void Promise.all([listCustomExercises(), bestE1rm(exerciseKey), exerciseHistory(exerciseKey)]).then(([customs, estimate, rows]) => {
      setCustom(customs);
      setBest(estimate);
      setHistory(rows);
    });
  }, [exerciseKey]);

  return (
    <>
      <Stack.Screen options={{ title: '', headerLargeTitle: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <PhotoCard source={photos.pull} height={240}>
          <AppText variant="kicker">{t('train')}</AppText>
          <AppText variant="title1">{exerciseTitle(exerciseKey, custom, language)}</AppText>
        </PhotoCard>
        <Glass style={{ alignItems: 'center' }}>
          <MuscleMap muscle="chest" />
          <ExerciseDemo url={demo} />
        </Glass>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Glass style={{ flex: 1 }}><AppText variant="caption1" tone="secondary">{t('bestE1rm')}</AppText><AppText variant="title2">{best == null ? '—' : formatNumber(best, 1, language)}</AppText></Glass>
          <Glass style={{ flex: 1 }}><AppText variant="caption1" tone="secondary">{t('history')}</AppText><AppText variant="title2">{history.length}</AppText></Glass>
        </View>
        <Glass>
          <AppText variant="footnote" tone="secondary">
            {t('bestE1rm')}
          </AppText>
          <AppText variant="title1">{best == null ? '—' : formatNumber(best, 1, language)}</AppText>
        </Glass>
        {history.length > 1 ? (
          <Glass>
            <LineChart values={history.map((session) => Math.max(...session.sets.map((set) => e1rm(set.weightKg, set.reps, set.warmup) ?? 0)))} color="#FA114F" />
          </Glass>
        ) : null}
        {history.length === 0 ? (
          <AppText variant="body" tone="secondary">
            {t('noHistory')}
          </AppText>
        ) : null}
        {history.map((session) => {
          const sessionBest = Math.max(...session.sets.map((set) => e1rm(set.weightKg, set.reps, set.warmup) ?? 0));
          return (
            <Glass key={session.finishedAt}>
              <AppText variant="headline">
                {new Date(session.finishedAt).toLocaleDateString(language === 'de' ? 'de-DE' : 'en-GB')}
              </AppText>
              <AppText variant="footnote" tone="secondary">
                {t('bestE1rm')} {sessionBest > 0 ? formatNumber(sessionBest, 1, language) : '—'}
              </AppText>
              {session.sets.map((set) => (
                <AppText key={set.id} variant="body" tone="secondary">
                  {set.warmup ? 'W ' : ''}
                  {set.weightKg ?? 0}×{set.reps ?? 0}
                </AppText>
              ))}
            </Glass>
          );
        })}
      </ScrollView>
    </>
  );
}
