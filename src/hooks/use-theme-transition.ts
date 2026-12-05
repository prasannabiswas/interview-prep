'use client';

import { useCallback, useRef } from 'react';
import { useTheme } from 'next-themes';

function applyWithTransition(nextTheme: string, setTheme: (theme: string) => void, transitioning: { current: boolean }) {
  if (transitioning.current) return;

  if (typeof document === 'undefined' || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTheme(nextTheme);
    return;
  }

  transitioning.current = true;
  const transition = document.startViewTransition(() => setTheme(nextTheme));
  void transition.finished.finally(() => {
    transitioning.current = false;
  });
}

/** useTheme() plus a radial-reveal View Transition on toggle; plain toggle when unsupported or reduced-motion. */
export function useThemeTransition() {
  const themeCtx = useTheme();
  const transitioning = useRef(false);

  const toggleTheme = useCallback(() => {
    const next = themeCtx.resolvedTheme === 'dark' ? 'light' : 'dark';
    applyWithTransition(next, themeCtx.setTheme, transitioning);
  }, [themeCtx.resolvedTheme, themeCtx.setTheme]);

  return { ...themeCtx, toggleTheme };
}
