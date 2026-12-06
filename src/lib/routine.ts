import type { RoutineBlock } from './routine-store';

const BREAK_MINS = 10;
export const DURATIONS = [15, 25, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360];

const CUSTOM = 'custom:';
/** Custom subjects carry their name in the id, so blocks keep their label after the subject leaves the list. */
export const customSubjectId = (name: string) => `${CUSTOM}${name}`;
export const customSubjectName = (id: string) => (id.startsWith(CUSTOM) ? id.slice(CUSTOM.length) : null);

const DAY_KEY = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
const CLOCK = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** Local calendar date as YYYY-MM-DD, so keys sort and compare as strings. */
export const dateKey = (date: Date) => DAY_KEY.format(date);
const atMinute = (mins: number) => new Date(2000, 0, 1, 0, mins);
export const formatClock = (mins: number) => CLOCK.format(atMinute(mins));
export const formatClockRange = (from: number, to: number) => CLOCK.formatRange(atMinute(from), atMinute(to));
export const formatWeekday = (date: Date) => WEEKDAY.format(date);
export const formatDayMonth = (date: Date) => DAY_MONTH.format(date);
export const formatDayRange = (days: Date[]) => DAY_MONTH.formatRange(days[0] ?? new Date(), days.at(-1) ?? new Date());

export function formatDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function weekFrom(today: string) {
  const [y = 1970, m = 1, d = 1] = today.split('-').map(Number);
  return Array.from({ length: 7 }, (_, i) => new Date(y, m - 1, d + i));
}

/** Past days leave the board: unfinished blocks go back to the backlog, finished ones are dropped. */
export function rollOver(blocks: RoutineBlock[], today: string) {
  return blocks.flatMap((block) => {
    if (block.date === null || block.date >= today) return [block];
    return block.done ? [] : [{ ...block, date: null }];
  });
}

export type DaySlot = { block: RoutineBlock; from: number; to: number };

/** Stacks a day's blocks from its start time with a short break between each. */
export function scheduleDay(blocks: RoutineBlock[], start: number) {
  const slots: DaySlot[] = [];
  let cursor = start;
  for (const block of blocks) {
    slots.push({ block, from: cursor, to: cursor + block.mins });
    cursor += block.mins + BREAK_MINS;
  }
  return slots;
}
