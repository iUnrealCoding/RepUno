import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { ChevronRight, Dumbbell, RotateCcw } from 'lucide-react-native';

import { startWorkout } from '@/db/train';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { useChromeInset } from '@/ui/chrome';
import { space } from '@/ui/theme';

const PROGRAMS = [
  { key: 'push', title: 'Push', minutes: '45 min', image: photos.push },
  { key: 'pull', title: 'Pull', minutes: '58 min', image: photos.pull },
  { key: 'legs', title: 'Legs', minutes: '50 min', image: photos.legs },
  { key: 'upper', title: 'Upper', minutes: '48 min', image: photos.upper },
] as const;

export default function TrainScreen() {
  const { t } = useApp();
  const bottom = useChromeInset();
  const [tab, setTab] = useState<'programs' | 'exercises' | 'history'>('programs');

  function begin() {
    void startWorkout(null).then((id) => router.push({ pathname: '/workout', params: { id: String(id) } }));
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: bottom, gap: space.md }}>
      <AppText variant="largeTitle">{t('train')}</AppText>
      <View style={{ flexDirection: 'row', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', padding: 4 }}>
        {(['programs', 'exercises', 'history'] as const).map((item) => (
          <PressableScale key={item} haptic="selection" onPress={() => setTab(item)} style={{ flex: 1 }}>
            <View style={{ minHeight: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === item ? '#1C1C1E' : 'transparent' }}>
              <AppText variant="footnote" tone={tab === item ? 'primary' : 'secondary'}>{item === 'programs' ? 'Programs' : item === 'exercises' ? 'Exercises' : 'History'}</AppText>
            </View>
          </PressableScale>
        ))}
      </View>
      {tab === 'programs' ? (
        <>
          <PhotoCard source={photos.train} height={240}>
            <AppText variant="kicker">Up next</AppText>
            <AppText variant="kicker">Week 3 · Day 2</AppText>
            <AppText variant="title1">Pull Hypertrophy</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="footnote" style={{ flex: 1 }}>7 exercises · 58 min · Intermediate</AppText>
              <Button label="Start" onPress={begin} />
            </View>
          </PhotoCard>
          <AppText variant="title2">Programs</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={220} decelerationRate="fast" contentContainerStyle={{ gap: 12 }}>
            {PROGRAMS.map((program) => (
              <PressableScale key={program.key} haptic="selection" onPress={() => router.push('/programs')} style={{ width: 200 }}>
                <PhotoCard source={program.image} height={240} radius={24}>
                  <AppText variant="kicker">{program.title}</AppText>
                  <AppText variant="footnote">{program.minutes}</AppText>
                </PhotoCard>
              </PressableScale>
            ))}
          </ScrollView>
          <AppText variant="title2">Quick start</AppText>
          <Glass padded={false}>
            <Row icon={<Dumbbell color="#fff" size={18} strokeWidth={1.75} />} label="Empty workout" onPress={begin} />
            <View style={{ height: 1, marginLeft: 52, backgroundColor: 'rgba(255,255,255,0.08)' }} />
            <Row icon={<RotateCcw color="#fff" size={18} strokeWidth={1.75} />} label="Repeat last" onPress={() => router.push('/workout-history')} />
          </Glass>
        </>
      ) : null}
      {tab === 'exercises' ? (
        <PressableScale haptic="selection" onPress={() => router.push('/library')}>
          <Glass><AppText variant="title2">Open the library</AppText><AppText variant="footnote" tone="secondary">Search every exercise.</AppText></Glass>
        </PressableScale>
      ) : null}
      {tab === 'history' ? (
        <PressableScale haptic="selection" onPress={() => router.push('/workout-history')}>
          <Glass><AppText variant="title2">Session history</AppText><AppText variant="footnote" tone="secondary">Volume, sets and duration.</AppText></Glass>
        </PressableScale>
      ) : null}
    </ScrollView>
  );
}

function Row({ icon, label, onPress }: { icon: ReactNode; label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} feedback="row">
      <View style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
        <AppText variant="body" style={{ flex: 1 }}>{label}</AppText>
        <ChevronRight color="rgba(255,255,255,0.64)" size={18} strokeWidth={1.75} />
      </View>
    </PressableScale>
  );
}
