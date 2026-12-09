import { useEffect, useRef, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { motion, withAlpha } from './theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function Ring({
  progress,
  color,
  size,
  stroke,
  delayMs = 0,
  children,
  label,
}: {
  progress: number;
  color: string;
  size: number;
  stroke: number;
  delayMs?: number;
  children?: ReactNode;
  label: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const shown = useSharedValue(0);
  const appeared = useRef(false);

  useEffect(() => {
    const next = Math.max(0, Math.min(progress, 1));
    const spring = withSpring(next, {
      duration: motion.ringDuration,
      dampingRatio: 1,
      reduceMotion: ReduceMotion.System,
    });
    shown.set(appeared.current ? spring : withDelay(delayMs, spring));
    appeared.current = true;
  }, [delayMs, progress, shown]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - shown.get()),
  }));

  const center = size / 2;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.max(0, Math.min(progress, 1)) * 100) }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={withAlpha(color, 0.22)}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={withAlpha(color, 0.28)}
          strokeWidth={stroke + 8}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}
