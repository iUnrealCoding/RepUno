export type Palette = {
  canvas: string;
  raised: string;
  inner: string;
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
  hairline: string;
  hairlineStrong: string;
  onAccent: string;
};

export const colors: Palette = {
  canvas: '#000000',
  raised: '#0B0B0D',
  inner: '#141416',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  move: '#FA114F',
  exercise: '#92E82A',
  stand: '#1EE4E1',
  accent: '#FF375F',
  accentPressed: '#D80E45',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.78)',
  textTertiary: 'rgba(255,255,255,0.64)',
  separator: 'rgba(255,255,255,0.08)',
  hairline: 'rgba(255,255,255,0.08)',
  hairlineStrong: 'rgba(255,255,255,0.14)',
  onAccent: '#FFFFFF',
};

export const lightColors: Palette = {
  ...colors,
  canvas: '#000000',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.78)',
  textTertiary: 'rgba(255,255,255,0.64)',
  onAccent: '#FFFFFF',
};

/** 4-point grid. Screen gutter is 20. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 56,
} as const;

export const radius = {
  hero: 28,
  card: 24,
  tile: 16,
  chip: 14,
  control: 14,
  pill: 999,
  sheet: 28,
} as const;

export const springs = {
  press: { mass: 0.4, damping: 16, stiffness: 220 },
  fill: { mass: 0.6, damping: 14, stiffness: 90 },
  sheet: { mass: 0.7, damping: 18, stiffness: 180 },
} as const;

export const haptics = {
  press: 'light',
  select: 'selection',
  commit: 'medium',
  success: 'success',
  warning: 'warning',
} as const;

export const type = {
  hero: { fontSize: 40, lineHeight: 42 },
  largeTitle: { fontSize: 34, lineHeight: 38 },
  title1: { fontSize: 34, lineHeight: 38 },
  title2: { fontSize: 22, lineHeight: 26 },
  title3: { fontSize: 20, lineHeight: 24 },
  headline: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 17, lineHeight: 22 },
  callout: { fontSize: 16, lineHeight: 21 },
  subheadline: { fontSize: 15, lineHeight: 20 },
  footnote: { fontSize: 13, lineHeight: 18 },
  caption1: { fontSize: 12, lineHeight: 16 },
  caption2: { fontSize: 11, lineHeight: 14 },
  metric: { fontSize: 64, lineHeight: 64 },
  metricM: { fontSize: 28, lineHeight: 30 },
  kicker: { fontSize: 11, lineHeight: 14 },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  pressMs: 120,
  pressScale: 0.97,
  ringDuration: 700,
  staggerMs: 50,
} as const;

/** Clears the floating tab bar and the live workout player. */
export const tabClearance = 148;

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
