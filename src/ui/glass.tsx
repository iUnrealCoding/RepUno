import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, space } from './theme';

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
  return (
    <View
      style={[
        shell,
        { borderColor: highlighted ? colors.accent : 'rgba(255,255,255,0.14)' },
      ]}
    >
      <BlurView intensity={32} tint="dark" style={StyleSheet.absoluteFill} />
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
