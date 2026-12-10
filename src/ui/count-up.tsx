import { useEffect, useState } from 'react';
import { useAnimatedReaction, useSharedValue, withSpring, ReduceMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Lang } from '@/features/i18n/strings';
import { formatNumber } from '@/features/units/convert';

import { AppText } from './text';
import type { TypeVariant } from './theme';

const SPRING = { mass: 0.55, damping: 14, stiffness: 72, reduceMotion: ReduceMotion.System };

export function CountUp({
  value,
  digits = 0,
  language,
  variant = 'title1',
  tone = 'primary',
  style,
}: {
  value: number;
  digits?: number;
  language: Lang;
  variant?: TypeVariant;
  tone?: 'primary' | 'move' | 'secondary' | 'exercise';
  style?: { fontSize?: number; lineHeight?: number; fontWeight?: '700' };
}) {
  const shown = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    shown.set(withSpring(value, SPRING));
  }, [shown, value]);

  useAnimatedReaction(
    () => {
      const factor = 10 ** digits;
      return Math.round(shown.get() * factor) / factor;
    },
    (current, previous) => {
      if (current !== previous) scheduleOnRN(setDisplay, current);
    },
    [digits],
  );

  return (
    <AppText variant={variant} tone={tone} style={style}>
      {formatNumber(display, digits, language)}
    </AppText>
  );
}
