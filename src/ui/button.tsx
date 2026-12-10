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
  variant?: 'primary' | 'secondary' | 'plain' | 'destructive';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const filled = variant === 'primary' || variant === 'destructive';
  const background = variant === 'primary' ? colors.accent : variant === 'destructive' ? colors.move : 'transparent';
  return (
    <PressableScale
      accessibilityLabel={label}
      onPress={onPress}
      haptic={variant === 'destructive' ? 'medium' : 'light'}
      style={style}
    >
      <View
        style={{
          minHeight: 52,
          borderRadius: radius.control,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 20,
          backgroundColor: background,
          borderWidth: filled ? 0 : 1,
          borderColor: colors.separator,
        }}
      >
        <AppText variant="headline" tone={filled ? 'onAccent' : variant === 'plain' ? 'accent' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}
