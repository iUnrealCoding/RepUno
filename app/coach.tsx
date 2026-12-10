import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';

import { listEntries } from '@/db/user';
import { addWorkoutExercise, listFinishedWorkouts, startWorkout } from '@/db/train';
import { getCheckIn } from '@/db/checkin';
import { useAuth } from '@/features/auth/session';
import { todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { parseCoachResult, type CoachResult } from '@/features/ai/structured';
import { supabase } from '@/features/supabase/client';
import { exerciseTitle } from '@/features/train/catalog';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function CoachScreen() {
  const { t, profile, language } = useApp();
  const auth = useAuth();
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'chat' | 'plan'>('chat');
  const [result, setResult] = useState<CoachResult | null>(Platform.OS === 'web' ? { reply: 'Keep the bench at 42.5 and add a rep before you add weight. Protein is still short by about 30 g.', includePlan: true, planName: 'Upper', days: [{ name: 'Push', notes: 'Bench, row, press', exerciseIds: ['bb-bench', 'bb-row'] }], estimateName: '', estimateKcal: 0, estimateProteinG: 0, estimateCarbsG: 0, estimateFatG: 0 } : null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!auth.session) {
      setError(t('signInRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    const today = todayISO();
    const [entries, workouts, checkin] = await Promise.all([listEntries(today), listFinishedWorkouts(), getCheckIn(today)]);
    const { data, error: invokeError } = await supabase().functions.invoke('ai-coach', {
      body: {
        mode,
        message,
        context: {
          goals: profile ? { kcal: profile.kcalTarget, protein: profile.proteinG } : null,
          todayKcal: entries.reduce((sum, entry) => sum + (entry.values.kcal ?? 0), 0),
          recentWorkouts: workouts.slice(0, 5).map((row) => ({ volume: row.volume, finishedAt: row.finishedAt })),
          recovery: checkin,
        },
      },
    });
    setBusy(false);
    if (invokeError) {
      setError(invokeError.message);
      return;
    }
    setResult(parseCoachResult(data));
  }

  const prompts = [t('coachPrompt'), t('makePlan'), t('insightProtein')];
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: 120, gap: space.md }}>
          {!auth.session && Platform.OS !== 'web' ? (
            <Glass style={{ gap: 8 }}>
              <AppText variant="title2">{t('coach')}</AppText>
              <AppText variant="body" tone="secondary">{t('signInRequired')}</AppText>
            </Glass>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.hairlineStrong }} />
            <View>
              <AppText variant="title1">Coach</AppText>
              <AppText variant="footnote" tone="secondary">Online · knows your last 30 days</AppText>
            </View>
          </View>
          <PhotoCard source={photos.coach} height={150} />
          <View style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: '#1C1C1E', borderRadius: 18, padding: 12 }}>
            <AppText variant="body">Should I train legs today?</AppText>
          </View>
          <AppText variant="body">{result?.reply ?? t('coachNote')}</AppText>
          {busy ? <AppText variant="footnote" tone="secondary">{t('loading')}…</AppText> : null}
          {result?.includePlan ? (
            <Glass style={{ gap: 10 }}>
              <AppText variant="kicker" tone="secondary">{t('makePlan')}</AppText>
              <AppText variant="title2">{result.planName}</AppText>
              {result.days.flatMap((day) => day.exerciseIds).map((id) => (
                <View key={id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.hairline }}>
                  <AppText variant="body">{exerciseTitle(id, [], language)}</AppText>
                  <AppText variant="footnote" tone="tertiary">3 × 8</AppText>
                </View>
              ))}
              <Button label="Start session" onPress={() => {
                const ids = result.days.flatMap((day) => day.exerciseIds);
                void startWorkout(null).then(async (id) => {
                  for (const key of ids) await addWorkoutExercise(id, key);
                  router.push({ pathname: '/workout', params: { id: String(id) } });
                });
              }} />
            </Glass>
          ) : null}
          {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled style={{ flexGrow: 0, marginHorizontal: -4 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4, paddingRight: 28, paddingVertical: 6 }}>
            {prompts.map((prompt) => (
              <PressableScale key={prompt} haptic="selection" onPress={() => { setMessage(prompt); setMode(prompt === t('makePlan') ? 'plan' : 'chat'); }}>
                <View style={{ borderRadius: 20, borderWidth: 1, borderColor: colors.hairlineStrong, paddingHorizontal: 14, paddingVertical: 10 }}>
                  <AppText variant="footnote">{prompt}</AppText>
                </View>
              </PressableScale>
            ))}
          </ScrollView>
        </ScrollView>
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 16, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={message} onChangeText={setMessage} placeholder={t('coachPrompt')} placeholderTextColor={colors.textTertiary} style={{ flex: 1, color: colors.textPrimary, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.separator, paddingHorizontal: 16 }} />
          <PressableScale haptic="light" accessibilityLabel="Send" onPress={() => void send()}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="headline" tone="onAccent">↑</AppText>
            </View>
          </PressableScale>
        </View>
      </View>
    </>
  );
}

