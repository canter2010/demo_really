'use client';

import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { theme } from '@/config/theme';

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <div className="theme-picker" role="group" aria-label="Color de la página">
      <button type="button" aria-pressed={mounted && resolvedTheme === theme.light} onClick={() => setTheme(theme.light)}>Verde</button>
      <button type="button" aria-pressed={mounted && resolvedTheme === theme.dark} onClick={() => setTheme(theme.dark)}>Azul</button>
    </div>
  );
}
