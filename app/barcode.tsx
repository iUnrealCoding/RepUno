import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lookupBarcode } from '@/db/food';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function BarcodeScreen() {
  const params = useLocalSearchParams<{ mealId?: string; date?: string }>();
  const { t, language } = useApp();
  const insets = useSafeAreaInsets();
  const [permission, request] = useCameraPermissions();
  const [locked, setLocked] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);

  async function onScan(data: string) {
    if (locked) return;
    setLocked(true);
    const food = await lookupBarcode(data, language);
    if (food) {
      router.replace({
        pathname: '/amount',
        params: { source: food.source, ref: food.ref, mealId: params.mealId ?? '', date: params.date ?? '' },
      });
      return;
    }
    setMissing(data);
    setLocked(false);
  }

  if (!permission?.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, padding: space.lg, justifyContent: 'center', paddingBottom: insets.bottom + space.lg, gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 120, height: 120, borderRadius: 28, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="largeTitle">▦</AppText>
        </View>
        <AppText variant="title2">{t('cameraPermission')}</AppText>
        <Button label={t('allowCamera')} onPress={() => void request()} />
        <Button label={t('close')} variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'] }}
        onBarcodeScanned={locked ? undefined : (event) => void onScan(event.data)}
      />
      <Reticle />
      <View style={{ position: 'absolute', top: insets.top + 8, left: space.md, right: space.md, gap: space.sm }}>
        <PressableScale haptic="selection" onPress={() => router.back()}>
          <AppText variant="body" tone="onAccent">
            {t('close')}
          </AppText>
        </PressableScale>
        <AppText variant="headline" tone="onAccent">
          {missing ? t('barcodeNotFound') : t('pointAtBarcode')}
        </AppText>
        {missing ? (
          <Button
            label={t('createFood')}
            onPress={() =>
              router.replace({
                pathname: '/custom-food',
                params: { barcode: missing, mealId: params.mealId ?? '', date: params.date ?? '' },
              })
            }
          />
        ) : null}
      </View>
    </View>
  );
}

function Reticle() {
  const shift = useSharedValue(0);
  useEffect(() => {
    shift.set(withRepeat(withTiming(1, { duration: 1400 }), -1, true));
  }, [shift]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: shift.get() * 180 }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: '28%', alignSelf: 'center', width: 240, height: 240, borderRadius: 28, borderWidth: 1, borderColor: colors.onAccent, zIndex: 1 }}>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, height: 2, backgroundColor: colors.move }, line]} />
    </View>
  );
}
