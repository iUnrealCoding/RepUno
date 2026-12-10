import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { getSetting, setSetting } from '@/db/user';

import { colors, lightColors, type Palette } from './theme';

export type Appearance = 'system' | 'dark' | 'light';

type ThemeValue = {
  colors: Palette;
  mode: 'dark' | 'light';
  preference: Appearance;
  setAppearance: (next: Appearance) => void;
};

const ThemeContext = createContext<ThemeValue>({
  colors,
  mode: 'dark',
  preference: 'system',
  setAppearance: () => undefined,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<Appearance>('system');

  useEffect(() => {
    void getSetting('appearance').then((value) => {
      if (value === 'light' || value === 'dark' || value === 'system') setPreference(value);
    });
  }, []);

  const mode = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
  const value = useMemo<ThemeValue>(
    () => ({
      colors: mode === 'light' ? lightColors : colors,
      mode,
      preference,
      setAppearance: (next) => {
        setPreference(next);
        void setSetting('appearance', next);
      },
    }),
    [mode, preference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useColors(): Palette {
  return use(ThemeContext).colors;
}

export function useAppearance(): ThemeValue {
  return use(ThemeContext);
}

export function useStackScreenOptions() {
  const palette = useColors();
  return {
    headerLargeTitleEnabled: true as const,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: palette.canvas },
    headerLargeStyle: { backgroundColor: palette.canvas },
    headerTintColor: palette.textPrimary,
    contentStyle: { backgroundColor: palette.canvas },
  };
}
