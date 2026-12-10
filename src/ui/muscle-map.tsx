import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';

const front = require('../../assets/images/bodymap/front.jpg');
const back = require('../../assets/images/bodymap/back.jpg');

type Region = { id: string; cx: number; cy: number; rx: number; ry: number };

/** Regions in a 576×1024 viewBox, placed over the graphite renders. */
const FRONT: Region[] = [
  { id: 'chest', cx: 230, cy: 300, rx: 52, ry: 36 },
  { id: 'chest', cx: 346, cy: 300, rx: 52, ry: 36 },
  { id: 'shoulders', cx: 168, cy: 268, rx: 36, ry: 28 },
  { id: 'shoulders', cx: 408, cy: 268, rx: 36, ry: 28 },
  { id: 'biceps', cx: 150, cy: 380, rx: 22, ry: 48 },
  { id: 'triceps', cx: 426, cy: 380, rx: 22, ry: 48 },
  { id: 'core', cx: 288, cy: 400, rx: 36, ry: 52 },
  { id: 'quads', cx: 246, cy: 620, rx: 34, ry: 80 },
  { id: 'quads', cx: 330, cy: 620, rx: 34, ry: 80 },
  { id: 'calves', cx: 250, cy: 820, rx: 22, ry: 50 },
  { id: 'calves', cx: 326, cy: 820, rx: 22, ry: 50 },
];

const BACK: Region[] = [
  { id: 'traps', cx: 288, cy: 250, rx: 48, ry: 28 },
  { id: 'shoulders', cx: 176, cy: 280, rx: 32, ry: 26 },
  { id: 'shoulders', cx: 400, cy: 280, rx: 32, ry: 26 },
  { id: 'back', cx: 250, cy: 360, rx: 40, ry: 70 },
  { id: 'back', cx: 326, cy: 360, rx: 40, ry: 70 },
  { id: 'triceps', cx: 156, cy: 390, rx: 20, ry: 46 },
  { id: 'triceps', cx: 420, cy: 390, rx: 20, ry: 46 },
  { id: 'glutes', cx: 250, cy: 500, rx: 36, ry: 32 },
  { id: 'glutes', cx: 326, cy: 500, rx: 36, ry: 32 },
  { id: 'hamstrings', cx: 248, cy: 640, rx: 28, ry: 70 },
  { id: 'hamstrings', cx: 328, cy: 640, rx: 28, ry: 70 },
  { id: 'calves', cx: 252, cy: 820, rx: 20, ry: 48 },
  { id: 'calves', cx: 324, cy: 820, rx: 20, ry: 48 },
];

const DEFAULT_HEAT: Record<string, number> = {};

export function MuscleMap({
  muscle,
  heat = DEFAULT_HEAT,
  compact = false,
  mini = false,
}: {
  muscle?: string | null;
  heat?: Record<string, number>;
  compact?: boolean;
  mini?: boolean;
}) {
  const height = mini ? 120 : compact ? 220 : 280;
  const width = mini ? 56 : compact ? 100 : 132;
  return (
    <View accessibilityLabel="Muscle map" style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
      <Figure source={front} regions={FRONT} heat={heat} focus={muscle} width={width} height={height} />
      {mini ? null : <Figure source={back} regions={BACK} heat={heat} focus={muscle} width={width} height={height} />}
    </View>
  );
}

function Figure({
  source,
  regions,
  heat,
  focus,
  width,
  height,
}: {
  source: number;
  regions: Region[];
  heat: Record<string, number>;
  focus?: string | null;
  width: number;
  height: number;
}) {
  return (
    <View style={{ width, height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      <Svg width={width} height={height} viewBox="0 0 576 1024" style={StyleSheet.absoluteFill}>
        {regions.map((region, index) => {
          const value = focus ? (focus === region.id ? 0.9 : 0) : (heat[region.id] ?? 0);
          if (value <= 0.05) return null;
          const sore = value >= 0.66;
          return (
            <Ellipse
              key={`${region.id}-${index}`}
              cx={region.cx}
              cy={region.cy}
              rx={region.rx}
              ry={region.ry}
              fill={sore ? 'rgba(250,17,79,0.55)' : 'rgba(146,232,42,0.4)'}
            />
          );
        })}
      </Svg>
    </View>
  );
}
