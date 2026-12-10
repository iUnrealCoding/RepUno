import * as Haptics from 'expo-haptics';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, TextInput, View } from 'react-native';

import {
  createRoutine,
  deleteSet,
  finishWorkout,
  getWorkout,
  listCustomExercises,
  logSet,
  previousSets,
  setsForWorkout,
  workoutExercises,
  type CustomExercise,
  type TrainSet,
} from '@/db/train';
import { exerciseTitle } from '@/features/train/catalog';
import { suggestOverload } from '@/features/train/programs';
import { clearRestNotification, scheduleRestEnd } from '@/features/train/rest';
import { useApp } from '@/features/state';
import { parseDecimal } from '@/features/units/convert';
import { volumeKg } from '@/features/train/e1rm';
import { LinearGradient } from 'expo-linear-gradient';

import { Glass } from '@/ui/glass';
import { GlowRing } from '@/ui/glow-ring';
import { SwipeRow } from '@/ui/system';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

const REST_SECONDS = 90;

export default function WorkoutScreen() {
  const { id, rest } = useLocalSearchParams<{ id?: string; rest?: string }>();
  const workoutId = Number(id);
  const { t, language } = useApp();
  const [keys, setKeys] = useState<string[]>([]);
  const [sets, setSets] = useState<TrainSet[]>([]);
  const [previous, setPrevious] = useState<Record<string, TrainSet[]>>({});
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const restUntil = useRef<number | null>(null);
  const [remain, setRemain] = useState(rest === '1' ? 75 : 0);
  const [routineName, setRoutineName] = useState('');
  const [draft, setDraft] = useState<Record<string, { weight: string; reps: string; rpe: string; warmup: boolean }>>({});

  const reload = useCallback(() => {
    void (async () => {
      const [workout, exerciseKeys, logged, customs] = await Promise.all([
        getWorkout(workoutId),
        workoutExercises(workoutId),
        setsForWorkout(workoutId),
        listCustomExercises(),
      ]);
      if (!workout) return;
      setStartedAt(workout.startedAt);
      setKeys(exerciseKeys);
      setSets(logged);
      setCustom(customs);
      const history: Record<string, TrainSet[]> = {};
      for (const key of exerciseKeys) history[key] = await previousSets(key, workout.startedAt);
      setPrevious(history);
    })();
  }, [workoutId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  useEffect(() => {
    const tick = () => {
      const time = Date.now();
      setNow(time);
      const until = restUntil.current;
      if (until == null) return;
      if (until > time) {
        setRemain(Math.ceil((until - time) / 1000));
        return;
      }
      restUntil.current = null;
      setRemain(0);
      void clearRestNotification();
      if (process.env.EXPO_OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };
    const timer = setInterval(tick, 250);
    const kick = setTimeout(tick, 0);
    return () => {
      clearInterval(timer);
      clearTimeout(kick);
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const until = restUntil.current;
      if (until == null) return;
      const left = Math.ceil((until - Date.now()) / 1000);
      if (state === 'background' || state === 'inactive') void scheduleRestEnd(left, t('restDone'));
      else void clearRestNotification();
    });
    return () => sub.remove();
  }, [t]);

  function draftFor(key: string) {
    return draft[key] ?? { weight: '', reps: '', rpe: '', warmup: false };
  }

  async function commit(key: string) {
    const current = draftFor(key);
    const weight = parseDecimal(current.weight);
    const reps = parseDecimal(current.reps);
    const rpe = parseDecimal(current.rpe);
    if (reps == null || reps <= 0) return;
    await logSet({
      workoutId,
      exerciseKey: key,
      weightKg: weight,
      reps: Math.round(reps),
      rpe: rpe != null && rpe >= 1 && rpe <= 10 ? rpe : null,
      warmup: current.warmup,
    });
    if (process.env.EXPO_OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    restUntil.current = Date.now() + REST_SECONDS * 1000;
    setRemain(REST_SECONDS);
    setDraft((value) => ({ ...value, [key]: { ...current, reps: '' } }));
    reload();
  }

  const elapsed = startedAt > 0 && now > 0 ? now - startedAt : 0;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: 180, gap: space.md }}
      >
        <AppText variant="kicker" tone="secondary">{t('train')}</AppText>
        <AppText variant="largeTitle">{clock(elapsed)}</AppText>
        <AppText variant="footnote" tone="secondary">{Math.round(sets.reduce((sum, set) => sum + volumeKg(set.weightKg, set.reps, set.warmup), 0))} {t('kgLabel')} · {sets.length}</AppText>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {keys.map((key, index) => <View key={key} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: index === 0 ? colors.accent : colors.separator }} />)}
        </View>
        {keys.length === 0 ? (
          <AppText variant="body" tone="secondary">
            {t('emptyWorkout')}
          </AppText>
        ) : null}
        {keys.map((key) => {
          const logged = sets.filter((set) => set.exerciseKey === key);
          const last = previous[key] ?? [];
          const form = draftFor(key);
          return (
            <Glass key={key} style={{ gap: space.sm }}>
              <PressableScale haptic="selection" onPress={() => router.push({ pathname: '/exercise', params: { key } })}>
                <AppText variant="headline">{exerciseTitle(key, custom, language)}</AppText>
              </PressableScale>
              <AppText variant="caption1" tone="secondary">
                {t('previousSession')}: {last.length === 0 ? t('noHistory') : last.map(setLine).join('  ')}
              </AppText>
              {suggestOverload(last) != null ? (
                <AppText variant="caption1" tone="accent">
                  {t('overloadHint')} {suggestOverload(last)} {t('kgLabel')}
                </AppText>
              ) : null}
              <View style={{ flexDirection: 'row' }}>
                {[t('set'), t('previousSession'), t('kgLabel'), t('reps'), '✓'].map((label) => (
                  <AppText key={label} variant="caption2" tone="tertiary" style={{ flex: 1 }}>{label}</AppText>
                ))}
              </View>
              {logged.map((set, index) => (
                <SwipeRow key={set.id} onDelete={() => void deleteSet(set.id).then(reload)}>
                  <View style={{ flexDirection: 'row', minHeight: 48, alignItems: 'center', borderRadius: 12, backgroundColor: 'rgba(146,232,42,0.12)' }}>
                    <AppText variant="body" style={{ flex: 1 }}>{index + 1}</AppText>
                    <AppText variant="caption1" tone="secondary" style={{ flex: 1 }}>{last[index] ? setLine(last[index]) : '—'}</AppText>
                    <AppText variant="headline" style={{ flex: 1 }}>{set.weightKg ?? 0}</AppText>
                    <AppText variant="headline" style={{ flex: 1 }}>{set.reps ?? 0}</AppText>
                    <AppText variant="headline" tone="exercise" style={{ flex: 1 }}>✓</AppText>
                  </View>
                </SwipeRow>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
                <AppText variant="body" style={{ flex: 1 }}>{logged.length + 1}</AppText>
                <AppText variant="caption1" tone="tertiary" style={{ flex: 1 }}>—</AppText>
                <TextInput value={form.weight} onChangeText={(weight) => setDraft((value) => ({ ...value, [key]: { ...form, weight } }))} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={colors.textTertiary} style={{ flex: 1, color: colors.textPrimary, fontSize: 20, fontWeight: '700' }} />
                <TextInput value={form.reps} onChangeText={(reps) => setDraft((value) => ({ ...value, [key]: { ...form, reps } }))} keyboardType="number-pad" placeholder="reps" placeholderTextColor={colors.textTertiary} style={{ flex: 1, color: colors.textPrimary, fontSize: 20, fontWeight: '700' }} />
                <PressableScale haptic="medium" onPress={() => void commit(key)} style={{ flex: 1 }}><AppText variant="title3" tone="accent">✓</AppText></PressableScale>
              </View>
              <PressableScale
                haptic="selection"
                onPress={() => setDraft((value) => ({ ...value, [key]: { ...form, warmup: !form.warmup } }))}
              >
                <AppText variant="footnote" tone={form.warmup ? 'accent' : 'tertiary'}>
                  {t('warmup')}
                </AppText>
              </PressableScale>
              <PressableScale haptic="light" onPress={() => void commit(key)}>
                <AppText variant="body" tone="accent">
                  {t('addSet')}
                </AppText>
              </PressableScale>
            </Glass>
          );
        })}
        <PressableScale haptic="light" onPress={() => router.push({ pathname: '/library', params: { workoutId: String(workoutId) } })}>
          <View style={{ minHeight: 56, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.separator, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="headline" tone="accent">{t('addExercise')}</AppText>
          </View>
        </PressableScale>
        <TextInput
          value={routineName}
          onChangeText={setRoutineName}
          placeholder={t('routineName')}
          placeholderTextColor={colors.textTertiary}
          style={field}
        />
        <PressableScale
          haptic="selection"
          onPress={() => {
            if (!routineName.trim() || keys.length === 0) return;
            void createRoutine(routineName.trim(), keys).then(() => setRoutineName(''));
          }}
        >
          <AppText variant="body" tone="secondary">
            {t('saveRoutine')}
          </AppText>
        </PressableScale>
        <PressableScale haptic="medium" onPress={() => {
          void finishWorkout(workoutId).then(() => {
            void clearRestNotification();
            router.replace({ pathname: '/workout-detail', params: { id: String(workoutId) } });
          });
        }}>
          <LinearGradient colors={['#FA114F', '#FF375F']} style={{ minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="headline" tone="onAccent">{t('finishWorkout')}</AppText>
          </LinearGradient>
        </PressableScale>
      </ScrollView>
      {remain > 0 ? (
        <View style={restBar}>
          <GlowRing progress={Math.min(1, remain / REST_SECONDS)} color={colors.stand} size={160} stroke={14} label={t('rest')}>
            <AppText variant="title1">{clock(remain * 1000)}</AppText>
          </GlowRing>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <PressableScale haptic="selection" onPress={() => { restUntil.current = (restUntil.current ?? Date.now()) - 15000; }}><AppText variant="headline">−15s</AppText></PressableScale>
            <PressableScale haptic="selection" onPress={() => { restUntil.current = (restUntil.current ?? Date.now()) + 15000; }}><AppText variant="headline">+15s</AppText></PressableScale>
            <PressableScale haptic="medium" onPress={() => { restUntil.current = null; setRemain(0); void clearRestNotification(); }}><AppText variant="headline" tone="accent">{t('skipRest')}</AppText></PressableScale>
          </View>
        </View>
      ) : null}
    </>
  );
}

function setLine(set: TrainSet): string {
  const mark = set.warmup ? 'W ' : '';
  return `${mark}${set.weightKg ?? 0}×${set.reps ?? 0}`;
}

function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const field = {
  color: colors.textPrimary,
  fontSize: 17,
  minHeight: 44,
};

const restBar = {
  position: 'absolute' as const,
  left: 0,
  right: 0,
  bottom: 0,
  top: 0,
  backgroundColor: 'rgba(0,0,0,0.82)',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  gap: 24,
};
