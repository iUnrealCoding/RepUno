import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from './theme';
import { useColors } from './theme-context';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

type Haptic = 'light' | 'medium' | 'selection' | 'success' | 'none';

export function PressableScale({
  onPress,
  haptic = 'light',
  feedback = 'scale',
  disabled,
  style,
  children,
  accessibilityRole = 'button',
}: Omit<PressableProps, 'children' | 'style'> & {
  haptic?: Haptic;
  feedback?: 'scale' | 'row';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const colors = useColors();
  const [reduceMotion, setReduceMotion] = useState(false);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
    opacity: opacity.get(),
  }));

  const pressIn = useCallback(() => {
    if (!reduceMotion && feedback === 'scale') {
      scale.set(withTiming(motion.pressScale, { duration: motion.pressMs, easing: EASE_OUT }));
      opacity.set(withTiming(0.72, { duration: motion.pressMs, easing: EASE_OUT }));
    } else if (!reduceMotion) {
      opacity.set(withTiming(0.55, { duration: motion.pressMs, easing: EASE_OUT }));
    }
    if (process.env.EXPO_OS !== 'ios' || haptic === 'none') return;
    if (haptic === 'selection') void Haptics.selectionAsync();
    else if (haptic === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (haptic === 'medium') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [feedback, haptic, opacity, reduceMotion, scale]);

  const pressOut = useCallback(() => {
    scale.set(withTiming(1, { duration: motion.pressMs, easing: EASE_OUT }));
    opacity.set(withTiming(1, { duration: motion.pressMs, easing: EASE_OUT }));
  }, [opacity, scale]);

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      disabled={disabled}
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={({ pressed }) => [
        { minHeight: 44, minWidth: 44, justifyContent: 'center' },
        feedback === 'row' && pressed ? { backgroundColor: colors.separator } : null,
        style,
      ]}
    >
      <Animated.View style={feedback === 'scale' ? animated : undefined}>{children}</Animated.View>
    </Pressable>
  );
}
