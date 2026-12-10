import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space } from './theme';
import { useColors } from './theme-context';

/** Layered graphite card. Pass `overPhoto` only when content scrolls underneath. */
export function Glass({
  children,
  style,
  padded = true,
  highlighted = false,
  glow,
  overPhoto = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  highlighted?: boolean;
  glow?: string;
  overPhoto?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          borderRadius: radius.card,
          overflow: 'hidden',
          backgroundColor: overPhoto ? 'rgba(20,20,22,0.55)' : colors.raised,
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderColor: glow ?? (highlighted ? colors.accent : colors.hairline),
        },
      ]}
    >
      {overPhoto && Platform.OS !== 'web' ? <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      <View style={[{ padding: padded ? space.lg : 0, gap: space.sm }, style]}>{children}</View>
    </View>
  );
}
