import { getLocales } from 'expo-localization';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { prepareFoodDatabases, type DatabaseKind } from '../db/food';
import { getProfile, saveProfile as persistProfile } from '../db/user';
import type { Profile } from '../db/types';
import { addDays, todayISO } from './dates';
import { deviceLang, translate, type CopyKey, type Lang } from './i18n/strings';

type AppContextValue = {
  ready: boolean;
  error: string | null;
  profile: Profile | null;
  language: Lang;
  date: string;
  revision: number;
  foodKind: DatabaseKind;
  setDate: (iso: string) => void;
  shiftDate: (days: number) => void;
  refresh: () => void;
  saveProfile: (profile: Profile) => Promise<void>;
  setLanguage: (lang: Lang) => Promise<void>;
  setFoodKind: (kind: DatabaseKind) => void;
  t: (key: CopyKey) => string;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppState({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [language, setLanguageState] = useState<Lang>('en');
  const [date, setDate] = useState(todayISO);
  const [revision, setRevision] = useState(0);
  const [foodKind, setFoodKind] = useState<DatabaseKind>('missing');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [stored, kind] = await Promise.all([
          getProfile(),
          prepareFoodDatabases().catch(() => 'missing' as const),
        ]);
        if (cancelled) return;
        setProfile(stored);
        setLanguageState(stored?.language ?? deviceLanguage());
        setFoodKind(kind);
        setReady(true);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'database');
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveProfile = useCallback(async (next: Profile) => {
    await persistProfile(next);
    setProfile(next);
    setLanguageState(next.language);
    setRevision((value) => value + 1);
  }, []);

  const setLanguage = useCallback(
    async (lang: Lang) => {
      setLanguageState(lang);
      if (profile) await saveProfile({ ...profile, language: lang });
    },
    [profile, saveProfile],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      error,
      profile,
      language,
      date,
      revision,
      foodKind,
      setDate,
      shiftDate: (days) => setDate((current) => addDays(current, days)),
      refresh: () => setRevision((value) => value + 1),
      saveProfile,
      setLanguage,
      setFoodKind,
      t: (key) => translate(language, key),
    }),
    [ready, error, profile, language, date, revision, foodKind, saveProfile, setLanguage],
  );

  return <AppContext value={value}>{children}</AppContext>;
}

export function useApp(): AppContextValue {
  const value = use(AppContext);
  if (!value) throw new Error('useApp must be used inside AppState');
  return value;
}

function deviceLanguage(): Lang {
  return deviceLang(getLocales()[0]?.languageCode);
}
