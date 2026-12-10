import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { AppText } from './text';

export function ExerciseDemo({ url }: { url: string | null }) {
  if (url) return <Clip url={url} />;
  return <Illustration />;
}

function Clip({ url }: { url: string }) {
  const player = useVideoPlayer(url, (instance) => {
    instance.loop = true;
  });
  return <VideoView player={player} style={{ height: 220, borderRadius: 16 }} nativeControls contentFit="contain" />;
}

function Illustration() {
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [lift]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: -18 * lift.get() }] }));
  return (
    <View style={{ height: 160, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={[{ width: 84, height: 10, borderRadius: 5, backgroundColor: '#ff9f0a' }, bar]} />
      <View style={{ width: 28, height: 72, borderRadius: 14, backgroundColor: '#8e8e93', marginTop: 8 }} />
      <AppText variant="caption1" tone="tertiary">
        Demo
      </AppText>
    </View>
  );
}
