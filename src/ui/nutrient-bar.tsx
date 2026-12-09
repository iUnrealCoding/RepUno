import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, withAlpha } from './theme';

export function NutrientBar({
  fraction,
  over,
}: {
  fraction: number;
  over: boolean;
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
  return (
    <View
      style={{
        height: 4,
        borderRadius: 999,
        backgroundColor: colors.separator,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          {
            height: 4,
            borderRadius: 999,
            backgroundColor: over ? colors.move : withAlpha('#FFFFFF', 0.82),
          },
          fill,
        ]}
      />
    </View>
  );
}
