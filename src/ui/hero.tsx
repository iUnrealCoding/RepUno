import { View } from 'react-native';

import { LogoMark } from './brand';
import { PhotoCard, photos } from './photo';
import { AppText } from './text';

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
