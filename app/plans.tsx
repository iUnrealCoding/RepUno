import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';

import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

const BENEFITS = ['Personalized AI coaching', 'Advanced performance analytics', 'Unlimited program access', 'Ad-free experience'];

export default function PlansScreen() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  const [yearly, setYearly] = useState(true);
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <PhotoCard source={photos.plans} height={420} radius={0}>
          <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <PressableScale haptic="selection" accessibilityLabel={t('close')} onPress={() => router.back()}><X color="#fff" size={22} /></PressableScale>
            <AppText variant="footnote">Restore</AppText>
          </View>
          <AppText variant="hero">Train like it matters.</AppText>
          <AppText variant="body">UnoRep Pro unlocks the AI coach, advanced analytics and every program.</AppText>
        </PhotoCard>
        <View style={{ paddingHorizontal: space.lg, gap: 16, marginTop: 8 }}>
          {BENEFITS.map((item) => (
            <View key={item} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Check color="#fff" size={18} strokeWidth={1.75} />
              <AppText variant="body">{item}</AppText>
            </View>
          ))}
          <PressableScale haptic="selection" onPress={() => setYearly(true)}>
            <View style={{ minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: yearly ? colors.accent : colors.hairlineStrong, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="headline">Yearly €59.99 · €5.00/mo</AppText>
              <View style={{ backgroundColor: colors.accent, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                <AppText variant="caption2">SAVE 30%</AppText>
              </View>
            </View>
          </PressableScale>
          <PressableScale haptic="selection" onPress={() => setYearly(false)}>
            <View style={{ minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: yearly ? colors.hairlineStrong : colors.accent, paddingHorizontal: 16, justifyContent: 'center' }}>
              <AppText variant="headline">Monthly €7.99</AppText>
            </View>
          </PressableScale>
          <Button label="Continue" onPress={() => undefined} />
          <AppText variant="caption1" tone="tertiary" style={{ textAlign: 'center' }}>{t('comingSoonNote')} · Terms · Privacy</AppText>
        </View>
      </ScrollView>
    </View>
  );
}
