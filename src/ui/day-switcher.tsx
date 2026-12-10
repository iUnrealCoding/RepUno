import { View } from 'react-native';

import { Icon } from './icon';
import { PressableScale } from './pressable';
import { AppText } from './text';
import { colors } from './theme';

export function DaySwitcher({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
}: {
  label: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <PressableScale accessibilityLabel={previousLabel} haptic="none" onPress={onPrevious}>
        <Icon name="chevron.left" color={colors.textSecondary} />
      </PressableScale>
      <AppText variant="subheadline" tone="secondary">
        {label}
      </AppText>
      <PressableScale accessibilityLabel={nextLabel} haptic="none" onPress={onNext}>
        <Icon name="chevron.right" color={colors.textSecondary} />
      </PressableScale>
    </View>
  );
}
