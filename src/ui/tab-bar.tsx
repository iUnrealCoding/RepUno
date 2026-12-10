import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { ChartLine, CircleUser, Dumbbell, House, Utensils } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { activeWorkout, setsForWorkout, workoutExercises } from '@/db/train';
import { exerciseTitle } from '@/features/train/catalog';
import { useApp } from '@/features/state';
import { volumeKg } from '@/features/train/e1rm';

import { PressableScale } from './pressable';
import { AppText } from './text';
import { useColors } from './theme-context';

const ICONS = {
  home: House,
  train: Dumbbell,
  nutrition: Utensils,
  progress: ChartLine,
  profile: CircleUser,
} as const;

type Live = { id: number; startedAt: number; exercise: string; sets: number; volume: number };

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation?: { navigate: (name: string) => void };
  navigateToTab?: (routeKey: string) => void;
};

export function FloatingTabBar({ state, navigation, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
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

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 8), gap: 8 }}>
      {live ? (
        <PressableScale haptic="light" onPress={() => router.push({ pathname: '/workout', params: { id: String(live.id) } })}>
          <View style={[capsule, { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }]}>
            {Platform.OS === 'web' ? null : <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />}
            <AppText variant="footnote" style={{ flex: 1 }} numberOfLines={1}>{live.exercise || t('train')}</AppText>
            <AppText variant="caption1" tone="secondary">{formatClock(elapsed)} · {Math.round(live.volume)} kg</AppText>
          </View>
        </PressableScale>
      ) : null}
      <View style={[capsule, { flexDirection: 'row', minHeight: 64, paddingHorizontal: 6 }]}>
        {Platform.OS === 'web' ? null : <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />}
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const name = (route.name in ICONS ? route.name : 'home') as keyof typeof ICONS;
          const Icon = ICONS[name];
          const label = t(name);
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
              <View style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                {selected ? <View style={{ position: 'absolute', width: 56, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,55,95,0.35)' }} /> : null}
                <Icon size={22} color={selected ? '#FFFFFF' : colors.textSecondary} strokeWidth={1.75} />
                <AppText variant="caption2" tone={selected ? 'primary' : 'secondary'}>{label}</AppText>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

function formatClock(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const capsule = {
  borderRadius: 28,
  overflow: 'hidden' as const,
  backgroundColor: 'rgba(20,20,22,0.72)',
  borderWidth: StyleSheet.hairlineWidth * 2,
  borderColor: 'rgba(255,255,255,0.08)',
  paddingHorizontal: 16,
  paddingVertical: 10,
};
