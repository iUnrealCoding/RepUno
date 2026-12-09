import { SymbolView, type SFSymbol } from 'expo-symbols';

import { colors } from './theme';

export function Icon({
  name,
  color = colors.textPrimary,
  size = 22,
}: {
  name: SFSymbol;
  color?: string;
  size?: number;
}) {
  return (
    <SymbolView
      name={name}
      tintColor={color}
      size={size}
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}
