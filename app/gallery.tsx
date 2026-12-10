import { Stack } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { ActivityRings } from '@/ui/glow-ring';
import { MeshBackdrop } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { Badge, MetricTile, NavHeader } from '@/ui/system';
import { AppText } from '@/ui/text';
import { rings, space } from '@/ui/theme';
import { useColors } from '@/ui/theme-context';

/** Static frames for the design screenshots. They use the same components as the app. */
export default function GalleryScreen() {
  const colors = useColors();
  return (
    <>
      <Stack.Title>UnoRep</Stack.Title>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, backgroundColor: colors.canvas }}>
        <View accessibilityLabel="Home frame" style={{ gap: space.md }}>
          <NavHeader title="Today" subtitle="UnoRep" />
          <MeshBackdrop>
          <View style={{ alignItems: 'center' }}>
            <ActivityRings
              size={220}
              tracks={[
                { progress: 0.62, color: rings.calories, label: 'Calories' },
                { progress: 0.8, color: rings.protein, label: 'Protein' },
                { progress: 0.4, color: rings.carbs, label: 'Carbs' },
              ]}
            >
              <AppText variant="metric" style={{ color: '#FFFFFF' }}>840</AppText>
            </ActivityRings>
          </View>
          </MeshBackdrop>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <MetricTile label="Streak" value="6" />
            <MetricTile label="Readiness" value="82" />
          </View>
        </View>
        <View accessibilityLabel="Train frame" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <MuscleMap muscle="chest" />
          <View style={{ flex: 1, gap: space.sm }}>
            <AppText variant="title2">Train</AppText>
            <Badge label="Push" />
            <AppText variant="body" tone="secondary">Bench, row, and a short finisher.</AppText>
          </View>
        </View>
        <View accessibilityLabel="Plans frame" style={{ gap: space.sm }}>
          <AppText variant="largeTitle">Plans</AppText>
          <AppText variant="title3">Coming soon</AppText>
        </View>
      </ScrollView>
    </>
  );
}
