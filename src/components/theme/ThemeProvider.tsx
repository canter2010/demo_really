'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { theme } from '@/config/theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme={theme.defaultTheme}
      storageKey={theme.storageKey}
      enableSystem
      enableColorScheme={false}
    >
      {children}
    </NextThemesProvider>
  );
}
