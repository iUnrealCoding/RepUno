import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { getCheckIn, lastTrainedByMuscle, listCheckIns, saveCheckIn } from '@/db/checkin';
import { todayISO } from '@/features/dates';
import { readinessScore, recoveryAdvice, type CheckIn } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { GlowRing } from '@/ui/glow-ring';
import { HeroBanner } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { PressableScale } from '@/ui/pressable';
import { Sheet, Sparkline } from '@/ui/system';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

const EMPTY: CheckIn = { sleepHours: 7, sleepQuality: 3, stress: 2, energy: 3, soreness: {} };

export default function RecoverScreen() {
  const { t } = useApp();
  const [form, setForm] = useState<CheckIn>(EMPTY);
  const [muscles, setMuscles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sleep, setSleep] = useState<number[]>([6.2, 6.8, 7.1, 6.4, 7.4, 8, 6.9, 7.2, 6.6, 7.8, 7.1, 6.5, 7.6, 7]);
  const today = todayISO();

  const load = useCallback(() => {
    setError(null);
    void Promise.all([getCheckIn(today), lastTrainedByMuscle(), listCheckIns(14)])
      .then(([saved, trained, history]) => {
        if (history.length > 1) setSleep(history.map((row) => row.sleepHours));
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
        <HeroBanner kicker={t('recover')} title={t('dashReadiness')} detail={t('recoverLead')} />
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        <Glass style={{ alignItems: 'center', gap: 8 }}>
          <GlowRing progress={score / 100} color="#1EE4E1" size={180} stroke={14} label={t('dashReadiness')}>
            <AppText variant="metric" style={{ fontSize: 48 }}>{score}</AppText>
          </GlowRing>
          <AppText variant="body" tone="secondary">{advice === 'rest' ? t('adviceRest') : advice === 'deload' ? t('adviceDeload') : t('adviceTrain')}</AppText>
        </Glass>
        <Glass style={{ gap: 8 }}>
          <AppText variant="kicker" tone="secondary">{t('sleepHours')}</AppText>
          <Sparkline values={sleep} color="#1EE4E1" label={t('sleepHours')} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText variant="caption2" tone="tertiary">14d</AppText>
            <AppText variant="caption2" tone="tertiary">7d</AppText>
            <AppText variant="caption2" tone="tertiary">{t('today')}</AppText>
          </View>
        </Glass>
        <Glass style={{ alignItems: 'center', gap: 8 }}>
          <AppText variant="headline">{t('soreness')}</AppText>
          <MuscleMap heat={Object.fromEntries(Object.entries(form.soreness).map(([key, value]) => [key, value / 5]))} />
          <AppText variant="caption1" tone="tertiary">{t('tapMuscle')}</AppText>
        </Glass>
        <Button label={t('checkIn')} onPress={() => setSheet(true)} />
        <Sheet visible={sheet} onClose={() => setSheet(false)}>
          <AppText variant="title2">{t('checkIn')}</AppText>
          <Slider label={t('sleepHours')} low="4h" high="9h" value={form.sleepHours} min={4} max={9} onChange={(sleepHours) => setForm({ ...form, sleepHours })} />
          <Slider label={t('sleepQuality')} low="😫" high="😴" value={form.sleepQuality} min={1} max={5} onChange={(sleepQuality) => setForm({ ...form, sleepQuality })} />
          <Slider label={t('stress')} low="😌" high="🔥" value={form.stress} min={1} max={5} onChange={(stress) => setForm({ ...form, stress })} />
          <Slider label={t('energy')} low="🪫" high="⚡" value={form.energy} min={1} max={5} onChange={(energy) => setForm({ ...form, energy })} />
          <Button label={t('save')} onPress={() => { void save(); setSheet(false); }} />
        </Sheet>
      </ScrollView>
    </>
  );
}

function Slider({ label, low, high, value, min, max, onChange }: { label: string; low: string; high: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const ratio = (value - min) / (max - min || 1);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="footnote">{label}</AppText>
        <AppText variant="footnote" tone="secondary">{value}</AppText>
      </View>
      <View style={{ height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'center' }}>
        <View style={{ width: `${Math.max(8, ratio * 100)}%`, height: 28, borderRadius: 14, backgroundColor: colors.accent }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="caption1">{low}</AppText>
        <AppText variant="caption1">{high}</AppText>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((step) => (
          <PressableScale key={step} haptic="selection" onPress={() => onChange(step)} style={{ flex: 1, minHeight: 36 }}><AppText variant="caption2" tone={step === value ? 'accent' : 'tertiary'}>{step}</AppText></PressableScale>
        ))}
      </View>
    </View>
  );
}
