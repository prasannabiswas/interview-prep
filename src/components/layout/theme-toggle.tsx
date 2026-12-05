'use client';

import { Moon, Sun } from 'lucide-react';
import { useMounted } from '@/hooks/use-mounted';
import { useThemeTransition } from '@/hooks/use-theme-transition';

export function ThemeToggle() {
  const mounted = useMounted();
  const { resolvedTheme, toggleTheme } = useThemeTransition();
  const dark = !mounted || resolvedTheme !== 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground hover:bg-accent"
    >
      {dark ? <Sun className="size-[18px]" aria-hidden="true" /> : <Moon className="size-[18px]" aria-hidden="true" />}
      <span className="hidden sm:inline">{dark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
