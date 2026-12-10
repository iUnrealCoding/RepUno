import { View, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from './pressable';
import { AppText } from './text';
import { useColors } from './theme-context';

export function Button({
  label,
  onPress,
  variant = 'primary',
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'plain' | 'destructive';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const primary = variant === 'primary';
  const height = primary ? 56 : 44;
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} haptic={variant === 'destructive' ? 'medium' : 'light'} style={style}>
      <View
        style={{
          minHeight: height,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 22,
          backgroundColor: primary ? '#FFFFFF' : 'transparent',
          borderWidth: primary ? 0 : 1,
          borderColor: variant === 'destructive' ? colors.move : colors.hairlineStrong,
        }}
      >
        <AppText variant="headline" tone={primary ? 'ink' : variant === 'destructive' ? 'move' : variant === 'plain' ? 'secondary' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}
