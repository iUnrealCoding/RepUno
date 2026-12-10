import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, withAlpha } from './theme';

export function NutrientBar({
  fraction,
  over,
  color,
}: {
  fraction: number;
  over: boolean;
  color?: string;
}) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(
      withTiming(Math.max(0, Math.min(fraction, 1)), {
        duration: 420,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [fraction, width]);
  const fill = useAnimatedStyle(() => ({
    width: `${width.get() * 100}%`,
  }));
  const byPercent = fraction >= 1 ? colors.exercise : fraction >= 0.5 ? colors.stand : colors.move;
  return (
    <View
      style={{
        height: 10,
        borderRadius: 999,
        backgroundColor: colors.separator,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          {
            height: 10,
            borderRadius: 999,
            backgroundColor: over ? colors.move : fraction > 0 ? byPercent : (color ?? withAlpha('#FFFFFF', 0.88)),
          },
          fill,
        ]}
      />
    </View>
  );
}
