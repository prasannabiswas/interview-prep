import { dateKey, rollOver } from './routine';

export type RoutineBlock = {
  id: string;
  title: string;
  subject: string;
  mins: number;
  /** YYYY-MM-DD of the day it is planned on; null while it sits in the backlog. */
  date: string | null;
  done: boolean;
};

export type Routine = {
  blocks: RoutineBlock[];
  /** Study start in minutes after midnight, per weekday (0 = Sunday), so each weekday keeps its own time. */
  starts: number[];
  goal: number;
  nextKey: number;
  customSubjects: string[];
};

const KEY = 'bisdeck:routine:v1';
const EMPTY: Routine = { blocks: [], starts: [600, 1110, 1110, 1110, 1110, 1110, 600], goal: 180, nextKey: 1, customSubjects: [] };
const STEP = 30;

let cache: Routine | null = null;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBlock(value: unknown): value is RoutineBlock {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.subject === 'string' &&
    typeof value.mins === 'number' &&
    (value.date === null || typeof value.date === 'string') &&
    typeof value.done === 'boolean'
  );
}

function isStarts(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 7 && value.every((n) => typeof n === 'number');
}

function read(): Routine {
  if (cache) return cache;
  let stored: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    if (isRecord(parsed)) stored = parsed;
  } catch {
    stored = {};
  }
  cache = {
    blocks: rollOver(Array.isArray(stored.blocks) ? stored.blocks.filter(isBlock) : [], dateKey(new Date())),
    starts: isStarts(stored.starts) ? stored.starts : EMPTY.starts,
    goal: typeof stored.goal === 'number' ? stored.goal : EMPTY.goal,
    nextKey: typeof stored.nextKey === 'number' ? stored.nextKey : EMPTY.nextKey,
    customSubjects: Array.isArray(stored.customSubjects) ? stored.customSubjects.filter((s): s is string => typeof s === 'string') : [],
  };
  return cache;
}

function update(change: (current: Routine) => Routine) {
  const current = read();
  const next = change({ ...current, blocks: rollOver(current.blocks, dateKey(new Date())) });
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cache = next;
  }
  listeners.forEach((listener) => listener());
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const getSnapshot = read;
export const getServerSnapshot = () => EMPTY;

export function addBlock(input: Pick<RoutineBlock, 'title' | 'subject' | 'mins'>) {
  update((r) => ({
    ...r,
    blocks: [...r.blocks, { ...input, id: `BD-${r.nextKey}`, date: null, done: false }],
    nextKey: r.nextKey + 1,
  }));
}

/** Moves a block onto a day (null = backlog), in front of beforeId or at the end; going back to the backlog clears done. */
export function moveBlock(id: string, date: string | null, beforeId: string | null) {
  update((r) => {
    const block = r.blocks.find((b) => b.id === id);
    if (!block) return r;
    const moved = { ...block, date, done: date === null ? false : block.done };
    const rest = r.blocks.filter((b) => b.id !== id);
    const at = beforeId ? rest.findIndex((b) => b.id === beforeId) : -1;
    return { ...r, blocks: at < 0 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)] };
  });
}

export function updateBlock(id: string, changes: Pick<RoutineBlock, 'title' | 'subject' | 'mins'>) {
  update((r) => ({ ...r, blocks: r.blocks.map((b) => (b.id === id ? { ...b, ...changes } : b)) }));
}

export function removeBlock(id: string) {
  update((r) => ({ ...r, blocks: r.blocks.filter((b) => b.id !== id) }));
}

export function toggleDone(id: string) {
  update((r) => ({ ...r, blocks: r.blocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b)) }));
}

export function shiftStart(weekday: number, direction: 1 | -1) {
  update((r) => ({ ...r, starts: r.starts.map((s, i) => (i === weekday ? clamp(s + direction * STEP, 300, 1380) : s)) }));
}

export function addCustomSubject(name: string) {
  update((r) =>
    r.customSubjects.some((s) => s.toLowerCase() === name.toLowerCase()) ? r : { ...r, customSubjects: [...r.customSubjects, name] }
  );
}

export function removeCustomSubject(name: string) {
  update((r) => ({ ...r, customSubjects: r.customSubjects.filter((s) => s !== name) }));
}

export function shiftGoal(direction: 1 | -1) {
  update((r) => ({ ...r, goal: clamp(r.goal + direction * STEP, 30, 600) }));
}
