import { Stack } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';

import { listEntries } from '@/db/user';
import { listFinishedWorkouts } from '@/db/train';
import { getCheckIn } from '@/db/checkin';
import { useAuth } from '@/features/auth/session';
import { todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { parseCoachResult, type CoachResult } from '@/features/ai/structured';
import { supabase } from '@/features/supabase/client';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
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

  const prompts = [t('coachPrompt'), t('makePlan'), t('insightProtein')];
  return (
    <>
      <Stack.Title large>{t('coach')}</Stack.Title>
      <View style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: 120, gap: space.md }}>
          {!auth.session && Platform.OS !== 'web' ? (
            <Glass style={{ gap: 8 }}>
              <AppText variant="title2">{t('coach')}</AppText>
              <AppText variant="body" tone="secondary">{t('signInRequired')}</AppText>
            </Glass>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent }} />
            <View style={{ maxWidth: '80%', flexShrink: 1, borderRadius: 18, padding: 12, backgroundColor: '#1C1C1E' }}>
              <AppText variant="body">{result?.reply ?? t('coachNote')}</AppText>
            </View>
          </View>
          {busy ? <AppText variant="footnote" tone="secondary">{t('loading')}…</AppText> : null}
          {result?.includePlan ? (
            <Glass glow={colors.accent}>
              <AppText variant="kicker" tone="accent">{t('makePlan')}</AppText>
              <AppText variant="title3">{result.planName}</AppText>
              {result.days.map((day) => (
                <AppText key={day.name} variant="footnote" tone="secondary">{day.name}: {day.exerciseIds.join(', ')}</AppText>
              ))}
            </Glass>
          ) : null}
          {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingRight: 32, paddingVertical: 4 }}>
            {prompts.map((prompt) => (
              <PressableScale key={prompt} haptic="selection" onPress={() => { setMessage(prompt); setMode(prompt === t('makePlan') ? 'plan' : 'chat'); }}>
                <Glass><AppText variant="footnote">{prompt}</AppText></Glass>
              </PressableScale>
            ))}
          </ScrollView>
        </ScrollView>
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 16, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={message} onChangeText={setMessage} placeholder={t('coachPrompt')} placeholderTextColor={colors.textTertiary} style={{ flex: 1, color: colors.textPrimary, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.separator, paddingHorizontal: 16 }} />
          <PressableScale haptic="light" onPress={() => void send()}><AppText variant="title3" tone="accent">↑</AppText></PressableScale>
        </View>
      </View>
    </>
  );
}

