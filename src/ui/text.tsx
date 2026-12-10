import { Text, type TextProps, type TextStyle } from 'react-native';

import { useColors } from './theme-context';
import { type, type TypeVariant } from './theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'move' | 'exercise' | 'stand' | 'onAccent' | 'ink';

const DISPLAY: Partial<Record<TypeVariant, { family: string; tracking: number; upper?: boolean }>> = {
  hero: { family: 'Archivo-ExpandedBlack', tracking: -0.5, upper: true },
  largeTitle: { family: 'Archivo-ExpandedBold', tracking: -0.6 },
  title1: { family: 'Archivo-ExpandedBold', tracking: -0.6 },
  title2: { family: 'Archivo-SemiExpandedSemiBold', tracking: -0.3 },
  title3: { family: 'Archivo-SemiExpandedSemiBold', tracking: -0.3 },
  metric: { family: 'Archivo-ExpandedBold', tracking: -1.5 },
  metricM: { family: 'Archivo-ExpandedBold', tracking: -0.6 },
  kicker: { family: 'Archivo-Medium', tracking: 1.2, upper: true },
};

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
    ink: '#000000',
  };
  const face = type[variant];
  const display = DISPLAY[variant];
  const textStyle: TextStyle = {
    fontSize: face.fontSize,
    lineHeight: face.lineHeight,
    color: toneColor[tone],
    fontVariant: ['tabular-nums'],
    letterSpacing: display?.tracking ?? 0,
    textTransform: display?.upper ? 'uppercase' : 'none',
    fontFamily: display?.family,
    fontWeight: display ? undefined : variant === 'headline' ? '600' : '400',
  };
  return <Text allowFontScaling maxFontSizeMultiplier={1.35} style={[textStyle, style]} {...props} />;
}
