import { Stack } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, TextInput } from 'react-native';

import { listEntries } from '@/db/user';
import { listFinishedWorkouts } from '@/db/train';
import { getCheckIn } from '@/db/checkin';
import { useAuth } from '@/features/auth/session';
import { todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { parseCoachResult, type CoachResult } from '@/features/ai/structured';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function CoachScreen() {
  const { t, profile } = useApp();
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

  return (
    <>
      <Stack.Title large>{t('coach')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="footnote" tone="secondary">{t('coachNote')}</AppText>
        {!auth.session ? <AppText variant="body">{t('signInRequired')}</AppText> : null}
        <TextInput value={message} onChangeText={setMessage} placeholder={t('coachPrompt')} placeholderTextColor={colors.textTertiary} style={field} />
        <Button label={mode === 'chat' ? t('askCoach') : t('makePlan')} onPress={() => void send()} />
        <Button label={mode === 'chat' ? t('makePlan') : t('askCoach')} variant="secondary" onPress={() => setMode(mode === 'chat' ? 'plan' : 'chat')} />
        {busy ? <AppText variant="footnote">{t('loading')}</AppText> : null}
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
        {result ? (
          <Glass style={{ gap: space.sm }}>
            <AppText variant="body">{result.reply}</AppText>
            {result.includePlan ? (
              <>
                <AppText variant="headline">{result.planName}</AppText>
                {result.days.map((day) => (
                  <AppText key={day.name} variant="footnote" tone="secondary">
                    {day.name}: {day.exerciseIds.join(', ')}
                  </AppText>
                ))}
              </>
            ) : null}
          </Glass>
        ) : null}
      </ScrollView>
    </>
  );
}

const field = { color: colors.textPrimary, fontSize: 17, minHeight: 88 };
