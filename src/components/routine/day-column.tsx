'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type DaySlot, formatClock, formatClockRange, formatDayMonth, formatDuration, formatWeekday } from '@/lib/routine';
import { shiftStart, toggleDone } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BlockCard } from './block-card';
import type { SubjectInfo } from './subject-tones';
import type { BoardDnd } from './use-board-dnd';

export type DayPlan = {
  key: string;
  date: Date;
  offset: number;
  start: number;
  slots: DaySlot[];
  mins: number;
};

type DayColumnProps = {
  day: DayPlan;
  goal: number;
  dnd: BoardDnd;
  subjectOf: (id: string) => SubjectInfo;
  onEdit: (id: string) => void;
};

function StepButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex size-6 items-center justify-center rounded-md bg-secondary text-foreground hover:bg-secondary/70 [&_svg]:size-3.5"
      {...props}
    />
  );
}

export function DayColumn({ day, goal, dnd, subjectOf, onEdit }: DayColumnProps) {
  const { key, date, offset, start, slots, mins } = day;
  const last = slots.at(-1);
  const pct = Math.min(100, Math.round((mins / goal) * 100));
  const overBy = mins - goal;
  const isToday = offset === 0;
  const name = isToday ? 'Today' : offset === 1 ? 'Tomorrow' : formatWeekday(date);
  const dateLabel = offset <= 1 ? `${formatWeekday(date)} ${formatDayMonth(date)}` : formatDayMonth(date);

  return (
    <section
      aria-labelledby={`day-${key}`}
      {...dnd.dropProps(key)}
      className={cn(
        'flex min-h-[560px] flex-col gap-3 rounded-2xl border bg-card p-3',
        isToday && 'border-primary',
        dnd.isOver(key) && 'border-dashed border-primary'
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-1.5">
          <h3 id={`day-${key}`} className={cn('font-display text-[17px] font-bold', isToday && 'text-accent-text')}>
            {name}
          </h3>
          <span className="font-mono text-[12.5px] text-muted-foreground">{dateLabel}</span>
        </div>
        <div className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
          Starts
          <StepButton onClick={() => shiftStart(date.getDay(), -1)} aria-label={`Start ${name} 30 minutes earlier`}>
            <ChevronLeft />
          </StepButton>
          <span className="font-mono text-foreground">{formatClock(start)}</span>
          <StepButton onClick={() => shiftStart(date.getDay(), 1)} aria-label={`Start ${name} 30 minutes later`}>
            <ChevronRight />
          </StepButton>
        </div>
        <div>
          <div className="flex flex-wrap justify-between gap-x-1.5 text-[12.5px] whitespace-nowrap">
            <span className={cn('font-mono text-xs', last ? 'text-foreground' : 'text-muted-foreground')}>
              {last ? `${formatDuration(mins)} · ends ${formatClock(last.to)}` : 'Nothing planned'}
            </span>
            <span className={overBy > 0 ? 'font-semibold text-medium' : 'text-muted-foreground'}>
              {overBy > 0 ? `+${formatDuration(overBy)} over` : last ? `${pct}% of goal` : ''}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className={cn('h-full rounded-full', overBy > 0 ? 'bg-medium' : 'bg-primary')} style={{ width: `${pct}%` }} />
          </div>
        </div>
        {dnd.selected ? (
          <Button size="sm" onClick={() => dnd.moveSelectedTo(key)}>
            Move here
          </Button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {slots.map(({ block, from, to }) => (
          <BlockCard
            key={block.id}
            block={block}
            subject={subjectOf(block.subject)}
            label={formatClockRange(from, to)}
            meta={`${block.id} · ${formatDuration(block.mins)}`}
            dnd={dnd}
            onEdit={() => onEdit(block.id)}
            onToggleDone={() => toggleDone(block.id)}
          />
        ))}
        {slots.length === 0 ? (
          <div className="flex min-h-24 flex-1 items-center justify-center rounded-xl border border-dashed p-3 text-center text-[13px] text-muted-foreground">
            Drop a block here
            <br />
            or keep it a rest day
          </div>
        ) : null}
      </div>
    </section>
  );
}
