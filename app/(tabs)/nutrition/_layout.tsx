import { Stack } from 'expo-router/stack';

import { colors } from '@/ui/theme';

export default function NutritionLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.canvas },
        headerLargeStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.textPrimary,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    />
  );
}
