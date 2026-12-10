import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { activeWorkout } from '@/db/train';

const TAB = 88;
const PLAYER = 64;

/** Space a scroll view must leave so the glass tab bar and live player never cover content. */
export function useChromeInset() {
  const insets = useSafeAreaInsets();
  const [live, setLive] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void activeWorkout()
        .then((row) => {
          if (!cancelled) setLive(Boolean(row && row.finishedAt == null));
        })
        .catch(() => {
          if (!cancelled) setLive(false);
        });
    };
    load();
    const timer = setInterval(load, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  return Math.max(insets.bottom, 8) + TAB + (live ? PLAYER : 0) + 16;
}
