import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect, useState } from 'react';
import { Modal, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Polyline } from 'react-native-svg';

import { EmptyArt } from './brand';
import { Glass } from './glass';
import { PressableScale } from './pressable';
import { AppText } from './text';
import { radius, space, springs } from './theme';
import { useColors } from './theme-context';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <Glass style={style}>{children}</Glass>;
}

export function MetricTile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Card style={{ flex: 1, gap: 4 }}>
      <AppText variant="footnote" tone="secondary">{label}</AppText>
      <AppText variant="metric">{value}</AppText>
      {detail ? <AppText variant="caption1" tone="tertiary">{detail}</AppText> : null}
    </Card>
  );
}

export function Badge({ label, tone = 'accent' }: { label: string; tone?: 'accent' | 'secondary' }) {
  const colors = useColors();
  return (
    <View style={{ alignSelf: 'flex-start', minHeight: 24, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.separator, justifyContent: 'center' }}>
      <AppText variant="caption1" tone={tone}>{label}</AppText>
    </View>
  );
}

export function Avatar({ label }: { label: string }) {
  const colors = useColors();
  const letter = label.trim().slice(0, 1).toUpperCase() || 'U';
  return (
    <View accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.separator, alignItems: 'center', justifyContent: 'center' }}>
      <AppText variant="headline">{letter}</AppText>
    </View>
  );
}

export function InsetGroupedList({ children }: { children: ReactNode }) {
  return <Glass padded={false} style={{ paddingVertical: 4 }}>{children}</Glass>;
}

export function ListRow({ label, value, onPress }: { label: string; value?: string; onPress?: () => void }) {
  const body = (
    <View style={{ minHeight: 48, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <AppText variant="body">{label}</AppText>
      {value ? <AppText variant="body" tone="secondary">{value}</AppText> : null}
    </View>
  );
  if (!onPress) return body;
  return <PressableScale feedback="row" haptic="selection" accessibilityLabel={label} onPress={onPress}>{body}</PressableScale>;
}

export function SegmentedControl<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', borderRadius: radius.control, borderWidth: 1, borderColor: colors.separator, padding: 4, gap: 4 }}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <PressableScale key={option.id} haptic="selection" onPress={() => onChange(option.id)} style={{ flex: 1 }}>
            <View style={{ minHeight: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.accent : 'transparent' }}>
              <AppText variant="footnote" tone={selected ? 'onAccent' : 'primary'}>{option.label}</AppText>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function SearchField(props: TextInputProps) {
  const colors = useColors();
  return (
    <TextInput
      {...props}
      accessibilityLabel={props.placeholder}
      placeholderTextColor={colors.textTertiary}
      style={{ color: colors.textPrimary, fontSize: 17, minHeight: 48, paddingHorizontal: 16, borderRadius: radius.control, borderWidth: 1, borderColor: colors.separator }}
    />
  );
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (next: number) => void; label: string }) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <PressableScale accessibilityLabel={`${label} down`} haptic="selection" onPress={() => onChange(value - 1)}><AppText variant="title2">−</AppText></PressableScale>
      <AppText variant="metric">{String(value)}</AppText>
      <PressableScale accessibilityLabel={`${label} up`} haptic="selection" onPress={() => onChange(value + 1)}><AppText variant="title2">+</AppText></PressableScale>
    </View>
  );
}

export function NumberPad({ onKey }: { onKey: (key: string) => void }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {keys.map((key) => (
        <PressableScale key={key} haptic="selection" accessibilityLabel={key} onPress={() => onKey(key)} style={{ width: '30%', flexGrow: 1 }}>
          <View style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="title2">{key}</AppText>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

export function EmptyState({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ gap: space.md, paddingVertical: space.xl, alignItems: 'center' }}>
      <EmptyArt />
      <AppText variant="title2">{title}</AppText>
      <AppText variant="body" tone="secondary">{body}</AppText>
      {action && onAction ? <PressableScale haptic="light" onPress={onAction}><AppText variant="body" tone="accent">{action}</AppText></PressableScale> : null}
    </View>
  );
}

export function Skeleton({ height = 88 }: { height?: number }) {
  const colors = useColors();
  const opacity = useSharedValue(0.35);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.8, { duration: 900 }), -1, true));
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[{ height, borderRadius: radius.card, backgroundColor: colors.separator }, style]} />;
}

export function NavHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 8, paddingBottom: space.sm }}>
      {subtitle ? <AppText variant="footnote" tone="secondary">{subtitle}</AppText> : null}
      <AppText variant="largeTitle" accessibilityRole="header">{title}</AppText>
    </View>
  );
}

export function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const [index, setIndex] = useState(values.length - 1);
  const width = 280;
  const height = 88;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const points = values.map((value, item) => {
    const x = values.length <= 1 ? 0 : (item / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * (height - 8) - 4;
    return `${x},${y}`;
  }).join(' ');
  const pan = Gesture.Pan().onUpdate((event) => {
    const next = Math.max(0, Math.min(values.length - 1, Math.round((event.x / width) * (values.length - 1))));
    scheduleOnRN(setScrub, next);
  });
  function setScrub(next: number) {
    setIndex((current) => {
      if (current !== next && process.env.EXPO_OS === 'ios') void Haptics.selectionAsync();
      return next;
    });
  }
  return (
    <GestureDetector gesture={pan}>
      <View accessibilityLabel={label} style={{ gap: 8 }}>
        <AppText variant="title3">{values[index] ?? '—'}</AppText>
        <Svg width={width} height={height}>
          <Polyline points={points} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      </View>
    </GestureDetector>
  );
}

export function SwipeRow({ children, onDelete, onEdit }: { children: ReactNode; onDelete?: () => void; onEdit?: () => void }) {
  const x = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const pan = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .onUpdate((event) => {
      x.set(Math.max(-96, Math.min(96, event.translationX)));
    })
    .onEnd((event) => {
      if (event.translationX < -64 && onDelete) scheduleOnRN(onDelete);
      if (event.translationX > 64 && onEdit) scheduleOnRN(onEdit);
      x.set(withSpring(0, springs.press));
    });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const colors = useColors();
  const y = useSharedValue(0);
  const pan = Gesture.Pan().onUpdate((event) => {
    if (event.translationY > 0) y.set(event.translationY);
  }).onEnd((event) => {
    if (event.translationY > 120) scheduleOnRN(onClose);
    y.set(withSpring(0, springs.sheet));
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <PressableScale haptic="none" onPress={onClose} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ maxHeight: '86%', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: 'hidden', backgroundColor: colors.canvas }, style]}>
            <BlurView intensity={40} tint="dark" style={{ padding: space.lg, gap: space.md }}>
              <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: colors.separator }} />
              {children}
            </BlurView>
          </Animated.View>
        </GestureDetector>
      </PressableScale>
    </Modal>
  );
}
