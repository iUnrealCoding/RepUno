import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressableScale } from './pressable';
import { AppText } from './text';
import { colors, space } from './theme';

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="UnoRep">
      <Circle cx="24" cy="24" r="20" stroke="#FF375F" strokeWidth="3.5" fill="none" />
      <Circle cx="24" cy="24" r="13" stroke="#1EE4E1" strokeWidth="3" fill="none" strokeDasharray="30 52" />
      <Circle cx="24" cy="24" r="5" fill="#92E82A" />
    </Svg>
  );
}

export function EmptyArt({ kind = 'log' }: { kind?: 'log' | 'people' | 'search' | 'camera' }) {
  const glyph = kind === 'people' ? 'M16 20a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm16-2a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM6 36c1-8 6-12 10-12s9 4 10 12m6-14c5 0 10 3 11 12' : kind === 'search' ? 'M20 34a14 14 0 1 1 0-28 14 14 0 0 1 0 28zm10 2 8 8' : kind === 'camera' ? 'M8 16h6l3-4h10l3 4h6v20H8zM24 32a7 7 0 1 0 0-14 7 7 0 0 0 0 14z' : 'M10 14h28v22H10zm6 6h8m-8 6h16';
  return (
    <Svg width={72} height={72} viewBox="0 0 48 48">
      <Circle cx="24" cy="24" r="22" fill="rgba(255,55,95,0.12)" />
      <Path d={glyph} stroke="#FF375F" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
      <AppText variant="title3" accessibilityRole="header">{title}</AppText>
      {action && onAction ? (
        <PressableScale haptic="selection" accessibilityLabel={action} onPress={onAction}>
          <AppText variant="body" tone="accent">{action}</AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

export function InfoDisclosure({ label, body }: { label: string; body: string }) {
  return (
    <View style={{ gap: space.xxs, padding: space.md, borderRadius: 16, borderWidth: 1, borderColor: colors.separator }}>
      <AppText variant="caption1" tone="accent">{label}</AppText>
      <AppText variant="caption1" tone="tertiary">{body}</AppText>
    </View>
  );
}

const BURST = ['#FA114F', '#92E82A', '#1EE4E1', '#FF375F', '#FFFFFF'];

export function Burst() {
  return (
    <View pointerEvents="none" style={{ height: 8, alignItems: 'center' }}>
      {BURST.concat(BURST, BURST).map((color, index) => (
        <Piece key={`${color}-${index}`} index={index} color={color} />
      ))}
    </View>
  );
}

function Piece({ index, color }: { index: number; color: string }) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const opacity = useSharedValue(1);
  useEffect(() => {
    const angle = (index / 15) * Math.PI * 2;
    x.set(withTiming(Math.cos(angle) * (70 + (index % 4) * 18), { duration: 720 }));
    y.set(withTiming(Math.sin(angle) * 56 - 24, { duration: 720 }));
    opacity.set(withTiming(0, { duration: 900 }));
  }, [index, opacity, x, y]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
  return <Animated.View style={[{ position: 'absolute', width: 8, height: 8, borderRadius: 2, backgroundColor: color }, style]} />;
}

export function LaunchMark() {
  const scale = useSharedValue(0.82);
  useEffect(() => {
    scale.set(withRepeat(withSpring(1, { damping: 10, stiffness: 90 }), 1, true));
  }, [scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View style={{ flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', gap: space.md }}>
      <Animated.View style={style}>
        <LogoMark size={96} />
      </Animated.View>
      <AppText variant="title1">UnoRep</AppText>
    </View>
  );
}

export function muscleTint(muscle: string): string {
  if (muscle === 'back' || muscle === 'biceps') return colors.stand;
  if (muscle === 'quads' || muscle === 'glutes' || muscle === 'hamstrings' || muscle === 'calves') return colors.exercise;
  if (muscle === 'shoulders' || muscle === 'traps') return '#FFD60A';
  return colors.accent;
}
