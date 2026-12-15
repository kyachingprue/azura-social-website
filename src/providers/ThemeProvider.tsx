'use client';

import {type ReactNode, useEffect} from 'react';
import {Toaster} from 'sonner';
import {useAppSelector} from '@/src/hooks/useAppStore';
import {resolveIsDark} from '@/src/lib/themeTransition';

export function ThemeProvider({children}: {children: ReactNode}) {
  const mode = useAppSelector((s) => s.theme.mode);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const syncClass = () => {
      root.classList.toggle('dark', resolveIsDark(mode));
    };

    syncClass();
    media.addEventListener('change', syncClass);
    return () => media.removeEventListener('change', syncClass);
  }, [mode]);

  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        theme={mode === 'system' ? 'system' : mode}
        toastOptions={{
          className: 'font-sans text-sm',
        }}
      />
    </>
  );
}
