import { View, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from './pressable';
import { AppText } from './text';
import { radius } from './theme';
import { useColors } from './theme-context';

export function Button({
  label,
  onPress,
  variant = 'primary',
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const primary = variant === 'primary';
  return (
    <PressableScale onPress={onPress} haptic={primary ? 'light' : 'selection'} style={style}>
      <View
        style={{
          minHeight: 52,
          borderRadius: radius.control,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 20,
          backgroundColor: primary ? colors.accent : colors.surfaceElevated,
        }}
      >
        <AppText variant="headline" tone={primary ? 'onAccent' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}
