export type Palette = {
  canvas: string;
  surface: string;
  surfaceElevated: string;
  move: string;
  exercise: string;
  stand: string;
  accent: string;
  accentPressed: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  separator: string;
  onAccent: string;
};

export const colors: Palette = {
  canvas: '#000000',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  move: '#FA114F',
  exercise: '#92E82A',
  stand: '#1EE4E1',
  accent: '#FF375F',
  accentPressed: '#D80E45',
  textPrimary: 'rgba(255,255,255,1)',
  textSecondary: 'rgba(255,255,255,0.6)',
  textTertiary: 'rgba(255,255,255,0.35)',
  separator: 'rgba(255,255,255,0.1)',
  onAccent: '#FFFFFF',
};

export const lightColors: Palette = {
  canvas: '#FFFFFF',
  surface: '#F2F2F7',
  surfaceElevated: '#E5E5EA',
  move: '#FA114F',
  exercise: '#92E82A',
  stand: '#1EE4E1',
  accent: '#FF375F',
  accentPressed: '#D80E45',
  textPrimary: '#000000',
  textSecondary: 'rgba(0,0,0,0.6)',
  textTertiary: 'rgba(0,0,0,0.35)',
  separator: 'rgba(0,0,0,0.12)',
  onAccent: '#FFFFFF',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  card: 16,
  control: 16,
  pill: 999,
} as const;

/** Apple text styles. SF Pro is the iOS system font; do not set a custom family. */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' as const },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' as const },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' as const },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  caption1: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400' as const },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  pressMs: 120,
  pressScale: 0.97,
  ringDuration: 600,
  staggerMs: 70,
} as const;

export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = Number.parseInt(h.slice(0, 2), 16);
  const g = Number.parseInt(h.slice(2, 4), 16);
  const b = Number.parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export const rings = {
  calories: colors.move,
  protein: colors.exercise,
  carbs: colors.stand,
  fat: colors.accent,
} as const;
