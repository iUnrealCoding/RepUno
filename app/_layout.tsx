import { useFonts } from 'expo-font';
import { Stack } from 'expo-router/stack';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import * as SplashScreen from 'expo-splash-screen';

import { AuthProvider } from '@/features/auth/session';
import { AppState } from '@/features/state';
import { LaunchMark } from '@/ui/brand';
import { ThemeProvider, useColors, useStackScreenOptions } from '@/ui/theme-context';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [loaded] = useFonts({
    'Archivo-ExpandedBlack': require('../assets/fonts/Archivo-ExpandedBlack.ttf'),
    'Archivo-ExpandedBold': require('../assets/fonts/Archivo-ExpandedBold.ttf'),
    'Archivo-SemiExpandedSemiBold': require('../assets/fonts/Archivo-SemiExpandedSemiBold.ttf'),
    'Archivo-Medium': require('../assets/fonts/Archivo-Medium.ttf'),
  });
  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded]);
  if (!loaded) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <AppState>
            <RootStack />
          </AppState>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const colors = useColors();
  const screenOptions = useStackScreenOptions();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Stack
          screenOptions={{
            ...screenOptions,
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="splash" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="exercise" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="workout-detail" options={{ animation: 'fade_from_bottom' }} />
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
        <LaunchCover />
    </GestureHandlerRootView>
  );
}

function LaunchCover() {
  const [gone, setGone] = useState(false);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0.86);
  useEffect(() => {
    scale.set(withSpring(1, { damping: 12, stiffness: 140 }));
    const fade = setTimeout(() => opacity.set(withTiming(0, { duration: 280 })), 720);
    const hide = setTimeout(() => setGone(true), 1040);
    return () => {
      clearTimeout(fade);
      clearTimeout(hide);
    };
  }, [opacity, scale]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));
  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 20, backgroundColor: '#000000' }, style]}>
      <View style={{ flex: 1 }}>
        <LaunchMark />
      </View>
    </Animated.View>
  );
}
