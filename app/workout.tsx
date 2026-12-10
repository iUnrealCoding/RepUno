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
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { GlowRing } from '@/ui/glow-ring';
import { SwipeRow } from '@/ui/system';
import { Icon } from '@/ui/icon';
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
      <Stack.Title large>{clock(elapsed)}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: 140, gap: space.lg }}
      >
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
              {logged.map((set) => (
                <SwipeRow key={set.id} onDelete={() => void deleteSet(set.id).then(reload)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
                  <AppText variant="body" style={{ flex: 1 }}>
                    {setLine(set)}
                    {set.rpe != null ? `  RPE ${set.rpe}` : ''}
                  </AppText>
                  <PressableScale
                    accessibilityLabel={t('delete')}
                    haptic="medium"
                    onPress={() => {
                      void deleteSet(set.id).then(reload);
                    }}
                  >
                    <Icon name="trash" color={colors.textTertiary} size={18} />
                  </PressableScale>
                </View>
                </SwipeRow>
              ))}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={form.weight}
                  onChangeText={(weight) => setDraft((value) => ({ ...value, [key]: { ...form, weight } }))}
                  placeholder={t('kgLabel')}
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                  style={[field, { flex: 1 }]}
                />
                <TextInput
                  value={form.reps}
                  onChangeText={(reps) => setDraft((value) => ({ ...value, [key]: { ...form, reps } }))}
                  placeholder={t('reps')}
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  style={[field, { flex: 1 }]}
                />
                <TextInput
                  value={form.rpe}
                  onChangeText={(rpe) => setDraft((value) => ({ ...value, [key]: { ...form, rpe } }))}
                  placeholder={t('rpe')}
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                  style={[field, { flex: 1 }]}
                />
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
        <Button label={t('addExercise')} onPress={() => router.push({ pathname: '/library', params: { workoutId: String(workoutId) } })} />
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
        <Button
          label={t('finishWorkout')}
          onPress={() => {
            void finishWorkout(workoutId).then(() => {
              void clearRestNotification();
              router.replace({ pathname: '/workout-detail', params: { id: String(workoutId) } });
            });
          }}
        />
      </ScrollView>
      {remain > 0 ? (
        <View style={restBar}>
          <GlowRing progress={Math.min(1, remain / 90)} color={colors.stand} size={72} stroke={8} label={t('rest')}>
            <AppText variant="caption1">{clock(remain * 1000)}</AppText>
          </GlowRing>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="headline">{t('rest')}</AppText>
            <PressableScale
              haptic="selection"
              onPress={() => {
                restUntil.current = null;
                setRemain(0);
                void clearRestNotification();
              }}
            >
              <AppText variant="body" tone="accent">{t('skipRest')}</AppText>
            </PressableScale>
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
  left: 16,
  right: 16,
  bottom: 24,
  padding: 12,
  borderRadius: 28,
  borderWidth: 1,
  borderColor: colors.separator,
  backgroundColor: colors.canvas,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 12,
};
