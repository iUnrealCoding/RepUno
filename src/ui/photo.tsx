import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius } from './theme';

const grain = require('../../assets/images/grain.png');

export function PhotoCard({
  source,
  children,
  style,
  height = 280,
  radius: round = radius.hero,
}: {
  source: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  height?: number;
  radius?: number;
}) {
  return (
    <View style={[{ height, borderRadius: round, overflow: 'hidden', backgroundColor: '#000' }, style]}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      <Image source={grain} style={[StyleSheet.absoluteFill, { opacity: 0.18 }]} contentFit="cover" />
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.2)', '#000000']} locations={[0.35, 0.62, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 20 }}>{children}</View>
    </View>
  );
}

export const photos = {
  home: require('../../assets/images/photos/hero-home.jpg'),
  train: require('../../assets/images/photos/hero-train.jpg'),
  recover: require('../../assets/images/photos/hero-recover.jpg'),
  onboarding: require('../../assets/images/photos/hero-onboarding.jpg'),
  plans: require('../../assets/images/photos/hero-plans.jpg'),
  coach: require('../../assets/images/photos/hero-coach.jpg'),
  push: require('../../assets/images/photos/program-push.jpg'),
  pull: require('../../assets/images/photos/program-pull.jpg'),
  legs: require('../../assets/images/photos/program-legs.jpg'),
  upper: require('../../assets/images/photos/program-upper.jpg'),
  full: require('../../assets/images/photos/program-fullbody.jpg'),
  conditioning: require('../../assets/images/photos/program-conditioning.jpg'),
  nutrition: require('../../assets/images/photos/article-nutrition.jpg'),
  sleep: require('../../assets/images/photos/article-sleep.jpg'),
  hypertrophy: require('../../assets/images/photos/article-hypertrophy.jpg'),
  overload: require('../../assets/images/photos/article-overload.jpg'),
};
