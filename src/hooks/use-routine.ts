'use client';

import { useSyncExternalStore } from 'react';
import { dateKey } from '@/lib/routine';
import { getServerSnapshot, getSnapshot, subscribe } from '@/lib/routine-store';

export function useRoutine() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const everyMinute = (onChange: () => void) => {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
};

/** Today's local date key, rechecked each minute so the board rolls over at midnight; null while prerendering. */
export function useToday() {
  return useSyncExternalStore(
    everyMinute,
    () => dateKey(new Date()),
    () => null
  );
}
