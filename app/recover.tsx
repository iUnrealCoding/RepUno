import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { getCheckIn, lastTrainedByMuscle, listCheckIns, saveCheckIn } from '@/db/checkin';
import { todayISO } from '@/features/dates';
import { readinessScore, recoveryAdvice, type CheckIn } from '@/features/recover/score';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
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
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <AppText variant="largeTitle">Recover</AppText>
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <ReadyDial progress={score / 100} score={score} />
          <AppText variant="footnote" tone="secondary">{advice === 'rest' ? t('adviceRest') : advice === 'deload' ? t('adviceDeload') : t('adviceTrain')}</AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">{t('sleepHours')}</AppText><AppText variant="title3">{form.sleepHours}h</AppText></Glass>
          <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">Resting</AppText><AppText variant="title3">{48 + form.energy * 4}</AppText></Glass>
          <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">Strain</AppText><AppText variant="title3">{(form.stress * 2.4).toFixed(1)}</AppText></Glass>
        </View>
        <Button label={t('checkIn')} onPress={() => setSheet(true)} />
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
        <Sheet visible={sheet} onClose={() => setSheet(false)}>
          <AppText variant="title2">{t('checkIn')}</AppText>
          <Slider label={t('sleepHours')} low="4h" high="9h" value={form.sleepHours} min={4} max={9} onChange={(sleepHours) => setForm({ ...form, sleepHours })} />
          <Slider label={t('sleepQuality')} low="1" high="5" value={form.sleepQuality} min={1} max={5} onChange={(sleepQuality) => setForm({ ...form, sleepQuality })} />
          <Slider label={t('stress')} low="1" high="5" value={form.stress} min={1} max={5} onChange={(stress) => setForm({ ...form, stress })} />
          <Slider label={t('energy')} low="1" high="5" value={form.energy} min={1} max={5} onChange={(energy) => setForm({ ...form, energy })} />
          <Button label={t('save')} onPress={() => { void save(); setSheet(false); }} />
        </Sheet>
      </ScrollView>
    </>
  );
}

function ReadyDial({ progress, score }: { progress: number; score: number }) {
  const size = 230;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const arc = circ * 0.75;
  const filled = arc * Math.max(0, Math.min(progress, 1));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="ready" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#1EE4E1" />
            <Stop offset="1" stopColor="#92E82A" />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" strokeDasharray={`${arc} ${circ}`} strokeLinecap="round" rotation={135} origin={`${size / 2}, ${size / 2}`} />
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="url(#ready)" strokeWidth={stroke} fill="none" strokeDasharray={`${filled} ${circ}`} strokeLinecap="round" rotation={135} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <AppText variant="metric">{score}</AppText>
        <AppText variant="caption2" tone="secondary">% READY TO PUSH</AppText>
      </View>
    </View>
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
