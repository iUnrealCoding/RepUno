import Svg, { Ellipse, Path } from 'react-native-svg';

import { useColors } from './theme-context';

const ZONES: Record<string, { cx: number; cy: number; rx: number; ry: number }> = {
  chest: { cx: 80, cy: 78, rx: 22, ry: 14 },
  shoulders: { cx: 42, cy: 68, rx: 12, ry: 10 },
  biceps: { cx: 34, cy: 108, rx: 8, ry: 16 },
  triceps: { cx: 126, cy: 108, rx: 8, ry: 16 },
  core: { cx: 80, cy: 118, rx: 16, ry: 22 },
  quads: { cx: 64, cy: 190, rx: 12, ry: 28 },
  hamstrings: { cx: 96, cy: 196, rx: 10, ry: 24 },
  glutes: { cx: 80, cy: 158, rx: 18, ry: 12 },
  calves: { cx: 68, cy: 248, rx: 8, ry: 18 },
  back: { cx: 80, cy: 96, rx: 20, ry: 18 },
  traps: { cx: 80, cy: 58, rx: 16, ry: 8 },
  forearms: { cx: 28, cy: 140, rx: 6, ry: 14 },
};

export function MuscleMap({ muscle }: { muscle: string | null }) {
  const colors = useColors();
  const ink = colors.textTertiary;
  return (
    <Svg width={160} height={300} viewBox="0 0 160 300" accessibilityLabel={muscle ?? 'body'}>
      <Path d="M80 18c14 0 22 12 22 24s-8 20-22 20-22-8-22-20 8-24 22-24z" stroke={ink} fill="none" strokeWidth={1.5} />
      <Path d="M58 62c-16 8-28 28-30 52-8 28-6 48 2 70l14-8c-4-20-2-36 6-52 6-8 8-28 8-40zM102 62c16 8 28 28 30 52 8 28 6 48-2 70l-14-8c4-20 2-36-6-52-6-8-8-28-8-40z" stroke={ink} fill="none" strokeWidth={1.5} />
      <Path d="M62 70h36c8 40 6 70-2 100H64c-8-30-10-60-2-100z" stroke={ink} fill="none" strokeWidth={1.5} />
      <Path d="M64 172c-6 36-4 70 2 110M96 172c6 36 4 70-2 110" stroke={ink} fill="none" strokeWidth={1.5} />
      {Object.entries(ZONES).map(([name, zone]) => (
        <Ellipse
          key={name}
          cx={zone.cx}
          cy={zone.cy}
          rx={zone.rx}
          ry={zone.ry}
          fill={muscle === name ? colors.move : 'transparent'}
          opacity={muscle === name ? 0.85 : 0}
        />
      ))}
    </Svg>
  );
}
