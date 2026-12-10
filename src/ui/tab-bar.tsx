import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { activeWorkout, setsForWorkout, workoutExercises } from '@/db/train';
import { exerciseTitle } from '@/features/train/catalog';
import { useApp } from '@/features/state';
import { volumeKg } from '@/features/train/e1rm';

import { TabGlyph } from './glyphs';
import { GlowRing } from './glow-ring';
import { PressableScale } from './pressable';
import { AppText } from './text';
import { useAppearance } from './theme-context';

const NAMES = ['home', 'train', 'progress', 'nutrition', 'profile'] as const;

type Live = { id: number; startedAt: number; exercise: string; sets: number; volume: number };

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation?: { navigate: (name: string) => void };
  navigateToTab?: (routeKey: string) => void;
};

export function FloatingTabBar({ state, navigation, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useAppearance();
  const { t, language, revision } = useApp();
  const [live, setLive] = useState<Live | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void (async () => {
        const row = await activeWorkout().catch(() => null);
        if (cancelled) return;
        if (!row || row.finishedAt != null) {
          setLive(null);
          return;
        }
        const [keys, logged] = await Promise.all([workoutExercises(row.id), setsForWorkout(row.id)]);
        if (cancelled) return;
        setLive({
          id: row.id,
          startedAt: row.startedAt,
          exercise: exerciseTitle(keys[0] ?? '', [], language),
          sets: logged.length,
          volume: logged.reduce((sum, set) => sum + volumeKg(set.weightKg, set.reps, set.warmup), 0),
        });
      })();
    };
    load();
    const timer = setInterval(load, 4000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
      clearInterval(clock);
    };
  }, [language, revision]);

  const elapsed = live && now > 0 ? Math.max(0, Math.floor((now - live.startedAt) / 1000)) : 0;
  const index = useSharedValue(state.index);
  const barWidth = useSharedValue(0);
  useEffect(() => {
    index.set(withSpring(state.index, { damping: 16, stiffness: 180 }));
  }, [index, state.index]);
  const tabCount = state.routes.length;
  const indicator = useAnimatedStyle(() => ({
    transform: [{ translateX: barWidth.get() > 0 ? (barWidth.get() / Math.max(tabCount, 1)) * index.get() : 0 }],
  }));

  return (
    <View style={{ paddingHorizontal: 12, paddingBottom: Math.max(insets.bottom, 8), gap: 8, backgroundColor: colors.canvas }}>
      {live ? (
        <PressableScale haptic="light" onPress={() => router.push({ pathname: '/workout', params: { id: String(live.id) } })}>
          <BlurView intensity={40} tint={mode === 'light' ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'} style={{ borderRadius: 22, overflow: 'hidden', minHeight: 64, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <GlowRing progress={Math.min(1, live.sets / 12)} color={colors.accent} size={44} stroke={4} label={t('train')}>
              <AppText variant="caption2">{live.sets}</AppText>
            </GlowRing>
            <View style={{ flex: 1 }}>
              <AppText variant="headline" numberOfLines={1}>{live.exercise || t('train')}</AppText>
              <AppText variant="caption1" tone="secondary">{formatClock(elapsed)} · {Math.round(live.volume)} {t('kgLabel')}</AppText>
            </View>
          </BlurView>
        </PressableScale>
      ) : null}
      <BlurView intensity={48} tint={mode === 'light' ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'} onLayout={(event) => { barWidth.set(event.nativeEvent.layout.width); }} style={{ borderRadius: 28, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: colors.separator }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 8, bottom: 8, width: `${100 / Math.max(state.routes.length, 1)}%`, borderRadius: 18, backgroundColor: 'rgba(255,55,95,0.16)' }, indicator]} />
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const name = NAMES.includes(route.name as (typeof NAMES)[number]) ? route.name : 'home';
          const label = t(name as 'home' | 'train' | 'progress' | 'nutrition' | 'profile');
          return (
            <PressableScale
              key={route.key}
              haptic="selection"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => {
                if (navigation) navigation.navigate(route.name);
                else navigateToTab?.(route.key);
              }}
              style={{ flex: 1 }}
            >
              <View style={{ minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <TabGlyph name={name} color={selected ? colors.accent : colors.textSecondary} filled={selected} />
                {selected ? <View style={{ width: 18, height: 3, borderRadius: 2, backgroundColor: colors.accent }} /> : <View style={{ height: 3 }} />}
                <AppText variant="caption2" tone={selected ? 'accent' : 'secondary'}>{label}</AppText>
              </View>
            </PressableScale>
          );
        })}
      </BlurView>
    </View>
  );
}

function formatClock(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
