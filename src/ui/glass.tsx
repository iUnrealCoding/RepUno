import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { space } from './theme';
import { useAppearance } from './theme-context';

export function Glass({
  children,
  style,
  padded = true,
  highlighted = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  highlighted?: boolean;
}) {
  const { colors, mode } = useAppearance();
  const light = mode === 'light';
  return (
    <View
      style={[
        shell,
        {
          backgroundColor: light ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.045)',
          borderColor: highlighted ? colors.accent : light ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.14)',
        },
      ]}
    >
      <BlurView intensity={32} tint={light ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
      <View style={[{ padding: padded ? space.md : 0, gap: space.sm }, style]}>{children}</View>
    </View>
  );
}

const shell: ViewStyle = {
  borderRadius: 22,
  borderCurve: 'continuous',
  overflow: 'hidden',
  backgroundColor: 'rgba(255,255,255,0.045)',
  borderWidth: StyleSheet.hairlineWidth,
};
