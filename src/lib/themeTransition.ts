'use client';

import {flushSync} from 'react-dom';
import {ThemeMode} from '@/src/types';

export function resolveIsDark(mode: ThemeMode): boolean {
  if (typeof window === 'undefined') return false;
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface TransitionOrigin {
  x: number;
  y: number;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

export function applyAnimatedThemeChange(
  nextMode: ThemeMode,
  updateStore: () => void,
  origin?: TransitionOrigin
) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    updateStore();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDocument;
  const root = document.documentElement;
  const nextIsDark = resolveIsDark(nextMode);

  if (prefersReduced || typeof doc.startViewTransition !== 'function') {
    root.classList.add('theme-transitioning');
    updateStore();
    root.classList.toggle('dark', nextIsDark);
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 320);
    return;
  }

  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 28;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = doc.startViewTransition(() => {
    flushSync(() => {
      updateStore();
    });
    root.classList.toggle('dark', nextIsDark);
  });

  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      root.classList.toggle('dark', nextIsDark);
    });
}
