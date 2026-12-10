import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';

import { getCheckIn, lastTrainedByMuscle, saveCheckIn } from '@/db/checkin';
import { todayISO } from '@/features/dates';
import { MUSCLES, MUSCLE_LABEL } from '@/features/train/catalog';
import { muscleState, readinessScore, recoveryAdvice, type CheckIn } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { parseDecimal } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

const EMPTY: CheckIn = { sleepHours: 7, sleepQuality: 3, stress: 2, energy: 3, soreness: {} };

export default function RecoverScreen() {
  const { t, language } = useApp();
  const [form, setForm] = useState<CheckIn>(EMPTY);
  const [muscles, setMuscles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();

  const load = useCallback(() => {
    setError(null);
    void Promise.all([getCheckIn(today), lastTrainedByMuscle()])
      .then(([saved, trained]) => {
        if (saved) {
          setForm({
            sleepHours: saved.sleepHours,
            sleepQuality: saved.sleepQuality,
            stress: saved.stress,
            energy: saved.energy,
            soreness: saved.soreness,
          });
        }
        setMuscles(trained);
        setLoading(false);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [t, today]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const score = readinessScore(form);
  const advice = recoveryAdvice(score);

  async function save() {
    await saveCheckIn({ date: today, ...form });
    load();
  }

  return (
    <>
      <Stack.Title large>{t('recover')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <HeroBanner kicker={t('recover')} title={t('dashReadiness')} detail={t('insightReady')} />
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        <Glass>
          <AppText variant="footnote" tone="secondary">
            {t('dashReadiness')}
          </AppText>
          <AppText variant="largeTitle">{score}</AppText>
          <AppText variant="body" tone="secondary">
            {advice === 'rest' ? t('adviceRest') : advice === 'deload' ? t('adviceDeload') : t('adviceTrain')}
          </AppText>
        </Glass>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('checkIn')}</AppText>
          <Field label={t('sleepHours')} value={String(form.sleepHours)} onChange={(sleepHours) => setForm({ ...form, sleepHours: parseDecimal(sleepHours) ?? 0 })} />
          <Scale label={t('sleepQuality')} value={form.sleepQuality} onChange={(sleepQuality) => setForm({ ...form, sleepQuality })} />
          <Scale label={t('stress')} value={form.stress} onChange={(stress) => setForm({ ...form, stress })} />
          <Scale label={t('energy')} value={form.energy} onChange={(energy) => setForm({ ...form, energy })} />
          <AppText variant="footnote" tone="secondary">
            {t('soreness')}
          </AppText>
          {(['chest', 'back', 'shoulders', 'quads', 'hamstrings'] as const).map((muscle) => (
            <Scale
              key={muscle}
              label={MUSCLE_LABEL[language][muscle]}
              value={form.soreness[muscle] ?? 1}
              onChange={(value) => setForm({ ...form, soreness: { ...form.soreness, [muscle]: value } })}
            />
          ))}
          <Button label={t('save')} onPress={() => void save()} />
        </Glass>
        <Glass style={{ gap: 8 }}>
          <AppText variant="headline">{t('muscleRecovery')}</AppText>
          {MUSCLES.map((muscle) => (
            <View key={muscle} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="body">{MUSCLE_LABEL[language][muscle]}</AppText>
              <AppText variant="body" tone="secondary">
                {muscleState(muscles[muscle] ?? null, today) === 'recovering' ? t('recovering') : t('ready')}
              </AppText>
            </View>
          ))}
        </Glass>
      </ScrollView>
    </>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <View>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" placeholderTextColor={colors.textTertiary} style={{ color: colors.textPrimary, fontSize: 22, minHeight: 44 }} />
    </View>
  );
}

function Scale({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((step) => (
          <PressableScale key={step} haptic="selection" onPress={() => onChange(step)} style={{ flex: 1 }}>
            <View
              style={{
                minHeight: 36,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: value === step ? colors.accent : colors.surfaceElevated,
              }}
            >
              <AppText variant="footnote" tone={value === step ? 'onAccent' : 'primary'}>
                {step}
              </AppText>
            </View>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}
