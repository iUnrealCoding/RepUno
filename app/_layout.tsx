import { Stack } from 'expo-router/stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppState } from '@/features/state';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppState>
        <Stack
          screenOptions={{
            headerLargeTitleEnabled: true,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.canvas },
            headerLargeStyle: { backgroundColor: colors.canvas },
            headerTintColor: colors.textPrimary,
            contentStyle: { backgroundColor: colors.canvas },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="log" options={{ presentation: 'modal' }} />
          <Stack.Screen name="amount" options={{ presentation: 'modal' }} />
          <Stack.Screen name="custom-food" options={{ presentation: 'modal' }} />
          <Stack.Screen name="quick-add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="barcode" options={{ presentation: 'fullScreenModal', headerShown: false }} />
          <Stack.Screen name="goals" />
          <Stack.Screen name="meals" />
          <Stack.Screen name="about" />
          <Stack.Screen name="database" />
        </Stack>
      </AppState>
    </GestureHandlerRootView>
  );
}
