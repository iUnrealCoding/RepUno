import { Stack } from 'expo-router/stack';

import { useStackScreenOptions } from '@/ui/theme-context';

export default function ProgressLayout() {
  const screenOptions = useStackScreenOptions();
  return <Stack screenOptions={{ ...screenOptions, headerShown: false }} />;
}
