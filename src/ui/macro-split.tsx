import { View } from 'react-native';

import { rings } from './theme';

export function MacroSplit({
  protein,
  carbs,
  fat,
  height = 8,
}: {
  protein: number;
  carbs: number;
  fat: number;
  height?: number;
}) {
  const proteinKcal = Math.max(0, protein) * 4;
  const carbKcal = Math.max(0, carbs) * 4;
  const fatKcal = Math.max(0, fat) * 9;
  const total = proteinKcal + carbKcal + fatKcal;
  if (total <= 0) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        height,
        borderRadius: 999,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.08)',
      }}
    >
      <View style={{ flex: proteinKcal / total, backgroundColor: rings.protein }} />
      <View style={{ flex: carbKcal / total, backgroundColor: rings.carbs }} />
      <View style={{ flex: fatKcal / total, backgroundColor: rings.fat }} />
    </View>
  );
}
