import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';

import { AppText } from './text';

type Piece = { id: string; d: string };

const FRONT: Piece[] = [
  { id: 'traps', d: 'M86 58c10-8 28-8 38 0l-8 14c-8-6-22-6-30 0z' },
  { id: 'shoulders', d: 'M70 66c-16 4-22 22-16 36l16-8c-2-10 0-18 8-24z' },
  { id: 'shoulders', d: 'M140 66c16 4 22 22 16 36l-16-8c2-10 0-18-8-24z' },
  { id: 'chest', d: 'M78 74c8-4 20 0 24 12 2 10-6 20-18 20-14 0-22-12-20-22 2-6 8-10 14-10z' },
  { id: 'chest', d: 'M132 74c-8-4-20 0-24 12-2 10 6 20 18 20 14 0 22-12 20-22-2-6-8-10-14-10z' },
  { id: 'biceps', d: 'M62 104c-8 8-10 28-4 42l14-6c-2-12 0-24 6-32z' },
  { id: 'triceps', d: 'M148 104c8 8 10 28 4 42l-14-6c2-12 0-24-6-32z' },
  { id: 'forearms', d: 'M58 150c-6 14-4 32 4 44l12-8c-4-12-2-24 2-34z' },
  { id: 'forearms', d: 'M152 150c6 14 4 32-4 44l-12-8c4-12 2-24-2-34z' },
  { id: 'core', d: 'M92 108h16v16H92zm18 0h16v16h-16zM94 126h14v14H94zm16 0h14v14h-14zM96 142h12v14H96zm14 0h12v14h-12z' },
  { id: 'core', d: 'M78 112c8-2 12 8 12 28l-14 10c-8-12-8-26-4-34 2-2 4-4 6-4z' },
  { id: 'core', d: 'M132 112c-8-2-12 8-12 28l14 10c8-12 8-26 4-34-2-2-4-4-6-4z' },
  { id: 'quads', d: 'M86 168c-10 4-16 28-12 70l18-4c-2-28 0-48 6-66z' },
  { id: 'quads', d: 'M124 168c10 4 16 28 12 70l-18-4c2-28 0-48-6-66z' },
  { id: 'calves', d: 'M80 246c-8 6-10 28-4 58l14-4c-2-22 0-40 6-52z' },
  { id: 'calves', d: 'M130 246c8 6 10 28 4 58l-14-4c2-22 0-40-6-52z' },
];

const BACK: Piece[] = [
  { id: 'traps', d: 'M86 58c10-8 28-8 38 0l-6 16c-10-6-22-6-32 0z' },
  { id: 'shoulders', d: 'M68 68c-14 6-20 24-12 38l16-6c-4-12-2-20 6-28z' },
  { id: 'shoulders', d: 'M142 68c14 6 20 24 12 38l-16-6c4-12 2-20-6-28z' },
  { id: 'back', d: 'M84 78c12-6 30-6 42 0l8 36c-4 16-16 28-29 28s-25-12-29-28z' },
  { id: 'back', d: 'M78 118c8 10 14 16 14 28H92c0-8-4-16-10-24z' },
  { id: 'back', d: 'M132 118c-8 10-14 16-14 28h14c0-8 4-16 10-24z' },
  { id: 'triceps', d: 'M60 108c-8 10-8 30 0 44l12-8c-4-12-2-22 4-32z' },
  { id: 'triceps', d: 'M150 108c8 10 8 30 0 44l-12-8c4-12 2-22-4-32z' },
  { id: 'glutes', d: 'M86 160c-8 6-10 18-4 28 8 8 16 8 23 0 6-10 4-22-4-28-6-4-12-4-15 0z' },
  { id: 'glutes', d: 'M124 160c8 6 10 18 4 28-8 8-16 8-23 0-6-10-4-22 4-28 6-4 12-4 15 0z' },
  { id: 'hamstrings', d: 'M84 196c-8 8-10 36-4 62l16-2c-2-24 0-42 6-58z' },
  { id: 'hamstrings', d: 'M126 196c8 8 10 36 4 62l-16-2c2-24 0-42-6-58z' },
  { id: 'calves', d: 'M80 264c-6 8-6 30 2 52l14-6c-4-16-2-32 4-44z' },
  { id: 'calves', d: 'M130 264c6 8 6 30-2 52l-14-6c4-16 2-32-4-44z' },
];

const DEFAULT_HEAT: Record<string, number> = {
  chest: 0.86,
  shoulders: 0.62,
  biceps: 0.4,
  triceps: 0.48,
  back: 0.7,
  traps: 0.55,
  core: 0.34,
  quads: 0.58,
  hamstrings: 0.5,
  glutes: 0.44,
  calves: 0.28,
  forearms: 0.22,
};

export function MuscleMap({ muscle, heat = DEFAULT_HEAT, compact = false, mini = false }: { muscle?: string | null; heat?: Record<string, number>; compact?: boolean; mini?: boolean }) {
  const width = mini ? 84 : compact ? 168 : 340;
  const height = mini ? 110 : compact ? 220 : 250;
  return (
    <View accessibilityLabel="Muscle map" style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      <Figure pieces={FRONT} heat={heat} focus={muscle} width={mini ? width : width / 2} height={height} label={mini ? '' : 'Front'} />
      {compact || mini ? null : <Figure pieces={BACK} heat={heat} focus={muscle} width={width / 2} height={height} label="Back" />}
    </View>
  );
}

function Figure({ pieces, heat, focus, width, height, label }: { pieces: Piece[]; heat: Record<string, number>; focus?: string | null; width: number; height: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Svg width={width} height={label ? height - 16 : height} viewBox="0 0 210 330">
        <Path d="M105 18c16 0 26 12 24 26-2 12-12 18-20 20 22 6 40 22 44 46 6 28 2 48-8 66l8 8c6 18 2 40-8 70-6 20-8 40-4 58h-18c-2-16 0-34 4-50l-8-70c-2 20-6 48-10 70h-16c-4-22-8-50-10-70l-8 70c4 16 6 34 4 50H52c4-18 2-38-4-58-10-30-14-52-8-70l8-8c-10-18-14-38-8-66 4-24 22-40 44-46-8-2-18-8-20-20-2-14 8-26 24-26z" fill="#1A1A1C" stroke="#3A3A3C" strokeWidth={1.2} />
        {pieces.map((piece, index) => (
          <Path key={`${piece.id}-${index}`} d={piece.d} fill={fill(piece.id, heat, focus)} stroke="rgba(0,0,0,0.35)" strokeWidth={0.6} />
        ))}
      </Svg>
      {label ? <AppText variant="caption2" tone="tertiary">{label}</AppText> : null}
    </View>
  );
}

function fill(id: string, heat: Record<string, number>, focus?: string | null): string {
  const value = focus ? (focus === id ? 0.9 : 0.12) : heat[id] ?? 0.15;
  const red = Math.round(42 + value * (250 - 42));
  const green = Math.round(42 + value * (17 - 42));
  const blue = Math.round(44 + value * (79 - 44));
  return `rgb(${red},${green},${blue})`;
}
