import { LinearGradient } from 'expo-linear-gradient';
import { BlurMask, Canvas, Circle, Skia } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { LogoMark } from './brand';
import { PhotoCard, photos } from './photo';
import { AppText } from './text';
import { radius } from './theme';

function orbs(): boolean {
  try {
    return Boolean(Skia?.PathBuilder?.Make?.());
  } catch {
    return false;
  }
}

/** Dark athletic field. Accent orbs sit under the content. The card stays dark in both appearances. */
export function MeshBackdrop({ children }: { children: ReactNode }) {
  return (
    <View style={{ borderRadius: radius.card, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(250,17,79,0.45)' }}>
      <LinearGradient colors={['#2A0A14', '#070707', '#04221F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {orbs() ? (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Circle cx={36} cy={28} r={90} color="#FA114F" opacity={0.42}>
            <BlurMask blur={36} style="normal" />
          </Circle>
          <Circle cx={280} cy={200} r={110} color="#1EE4E1" opacity={0.28}>
            <BlurMask blur={48} style="normal" />
          </Circle>
          <Circle cx={180} cy={80} r={50} color="#92E82A" opacity={0.16}>
            <BlurMask blur={30} style="normal" />
          </Circle>
        </Canvas>
      ) : null}
      <View style={{ padding: 20, gap: 12 }}>{children}</View>
    </View>
  );
}

export function DisplayHeader({ title, date, avatar = 'A' }: { title: string; date?: string; avatar?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 4 }}>
      <View style={{ gap: 2, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LogoMark size={18} />
          {date ? <AppText variant="kicker" tone="secondary">{date}</AppText> : null}
        </View>
        <AppText variant="largeTitle" accessibilityRole="header">{title}</AppText>
      </View>
      <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
        <AppText variant="headline">{avatar}</AppText>
      </View>
    </View>
  );
}

const COVERS = [photos.hypertrophy, photos.nutrition, photos.sleep, photos.overload, photos.train, photos.recover, photos.coach];

export function HeroBanner({ kicker, title, detail }: { kicker: string; title: string; detail?: string }) {
  const index = [...kicker].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COVERS.length;
  return (
    <PhotoCard source={COVERS[index] ?? photos.train} height={210}>
      <AppText variant="kicker">{kicker}</AppText>
      <AppText variant="title1">{title}</AppText>
      {detail ? <AppText variant="footnote">{detail}</AppText> : null}
    </PhotoCard>
  );
}
