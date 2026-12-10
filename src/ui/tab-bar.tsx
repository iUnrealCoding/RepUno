import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { activeWorkout } from '@/db/train';
import { useApp } from '@/features/state';

import { PressableScale } from './pressable';
import { AppText } from './text';
import { useAppearance } from './theme-context';

const ICONS = {
  home: 'house',
  train: 'dumbbell',
  progress: 'chart.line.uptrend.xyaxis',
  nutrition: 'fork.knife',
  profile: 'person',
} as const;

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation?: { navigate: (name: string) => void };
  navigateToTab?: (routeKey: string) => void;
};

export function FloatingTabBar({ state, navigation, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useAppearance();
  const { t, revision } = useApp();
  const [activeId, setActiveId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void activeWorkout().then((row) => {
        if (!cancelled) setActiveId(row?.id ?? null);
      }).catch(() => undefined);
    };
    load();
    const timer = setInterval(load, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [revision]);

  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 8), gap: 8, backgroundColor: colors.canvas }}>
      {activeId ? (
        <PressableScale haptic="light" onPress={() => router.push({ pathname: '/workout', params: { id: String(activeId) } })}>
          <BlurView intensity={40} tint={mode === 'light' ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'} style={{ borderRadius: 20, overflow: 'hidden', minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: colors.separator }}>
            <AppText variant="headline">{t('resumeWorkout')}</AppText>
          </BlurView>
        </PressableScale>
      ) : null}
      <BlurView intensity={48} tint={mode === 'light' ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'} style={{ borderRadius: 32, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: colors.separator }}>
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const icon = ICONS[route.name as keyof typeof ICONS] ?? 'circle';
          const label = t(route.name === 'home' ? 'home' : route.name === 'train' ? 'train' : route.name === 'progress' ? 'progress' : route.name === 'nutrition' ? 'nutrition' : 'profile');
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
              <View style={{ minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <SymbolView name={icon} size={22} tintColor={selected ? colors.accent : colors.textSecondary} weight="regular" />
                <AppText variant="caption2" tone={selected ? 'accent' : 'secondary'}>{label}</AppText>
              </View>
            </PressableScale>
          );
        })}
      </BlurView>
    </View>
  );
}
