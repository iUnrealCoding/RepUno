import { Stack } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { MuscleMap } from '@/ui/muscle-map';
import { PhotoCard, photos } from '@/ui/photo';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

/** A quiet reference frame for the current system. */
export default function GalleryScreen() {
  return (
    <>
      <Stack.Screen options={{ title: '', headerLargeTitle: false }} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <PhotoCard source={photos.home} height={220}>
          <AppText variant="kicker">UnoRep</AppText>
          <AppText variant="title1">Today</AppText>
        </PhotoCard>
        <Glass style={{ alignItems: 'center', gap: space.md }}>
          <MuscleMap muscle="chest" />
          <AppText variant="footnote" tone="secondary">Chest</AppText>
        </Glass>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Glass style={{ flex: 1 }}>
            <AppText variant="caption2" tone="tertiary">Readiness</AppText>
            <AppText variant="title2">82</AppText>
          </Glass>
          <Glass style={{ flex: 1 }}>
            <AppText variant="caption2" tone="tertiary">Streak</AppText>
            <AppText variant="title2">6</AppText>
          </Glass>
        </View>
        <Button label="Start workout" onPress={() => undefined} />
      </ScrollView>
    </>
  );
}
