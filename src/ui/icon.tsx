import { SymbolView, type SFSymbol } from 'expo-symbols';

import { useColors } from './theme-context';

export function Icon({
  name,
  color,
  size = 22,
}: {
  name: SFSymbol;
  color?: string;
  size?: number;
}) {
  const colors = useColors();
  return (
    <SymbolView
      name={name}
      tintColor={color ?? colors.textPrimary}
      size={size}
      weight="regular"
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}
