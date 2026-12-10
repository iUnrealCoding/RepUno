import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { space } from './theme';
import { useAppearance } from './theme-context';

export function Glass({
  children,
  style,
  padded = true,
  highlighted = false,
  glow,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  highlighted?: boolean;
  glow?: string;
}) {
  const { colors, mode } = useAppearance();
  const light = mode === 'light';
  return (
    <View
      style={[
        shell,
        {
          backgroundColor: light ? '#FFFFFF' : '#141416',
          borderColor: glow ?? (highlighted ? colors.accent : colors.separator),
        },
      ]}
    >
      {Platform.OS === 'web' ? null : (
        <BlurView intensity={light ? 40 : 48} tint={light ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'} style={StyleSheet.absoluteFill} />
      )}
      <View style={[{ padding: padded ? space.md : 0, gap: space.sm }, style]}>{children}</View>
    </View>
  );
}

const shell: ViewStyle = {
  borderRadius: 28,
  borderCurve: 'continuous',
  overflow: 'hidden',
  backgroundColor: 'rgba(255,255,255,0.045)',
  borderWidth: StyleSheet.hairlineWidth,
};
