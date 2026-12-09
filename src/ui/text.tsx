import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, type, type TypeVariant } from './theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'move' | 'exercise' | 'stand' | 'onAccent';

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

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  ...props
}: TextProps & { variant?: TypeVariant; tone?: Tone }) {
  const face = type[variant];
  const textStyle: TextStyle = {
    fontSize: face.fontSize,
    lineHeight: face.lineHeight,
    fontWeight: face.fontWeight,
    color: toneColor[tone],
    fontVariant: ['tabular-nums'],
  };
  return <Text style={[textStyle, style]} {...props} />;
}
