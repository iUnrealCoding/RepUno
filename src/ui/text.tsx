import { Platform, Text, type TextProps, type TextStyle } from 'react-native';

import { useColors } from './theme-context';
import { type, type TypeVariant } from './theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'move' | 'exercise' | 'stand' | 'onAccent';

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  ...props
}: TextProps & { variant?: TypeVariant; tone?: Tone }) {
  const colors = useColors();
  const toneColor: Record<Tone, string> = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    accent: colors.accent,
    move: colors.move,
    exercise: colors.exercise,
    stand: colors.stand,
    onAccent: colors.onAccent,
  };
  const face = type[variant];
  const display = variant === 'metric' || variant === 'largeTitle' || variant === 'title1' || variant === 'title2' || variant === 'title3';
  const kicker = variant === 'kicker';
  const textStyle: TextStyle = {
    fontSize: face.fontSize,
    lineHeight: face.lineHeight,
    fontWeight: face.fontWeight,
    color: toneColor[tone],
    fontVariant: ['tabular-nums'],
    letterSpacing: kicker ? 1.6 : display ? -0.8 : 0,
    textTransform: kicker ? 'uppercase' : 'none',
    fontFamily: display ? 'SpaceGrotesk' : kicker ? 'SpaceGroteskMedium' : Platform.OS === 'ios' ? undefined : undefined,
  };
  return <Text allowFontScaling maxFontSizeMultiplier={1.4} style={[textStyle, style]} {...props} />;
}
