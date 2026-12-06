'use client';

import { Minus, Plus } from 'lucide-react';
import { formatDuration } from '@/lib/routine';
import { shiftGoal } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import type { SubjectInfo } from './subject-tones';

type RoutineHeaderProps = {
  range: string;
  planned: number;
  done: number;
  daysUsed: number;
  goal: number;
  mix: (SubjectInfo & { id: string; mins: number })[];
};

const statValue = 'mt-0.5 font-display text-[26px] font-bold';

function GoalButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground hover:bg-secondary/70 [&_svg]:size-4"
      {...props}
    />
  );
}

export function RoutineHeader({ range, planned, done, daysUsed, goal, mix }: RoutineHeaderProps) {
  const mixLabel = mix.length
    ? `Study time by subject: ${mix.map((m) => `${m.name} ${formatDuration(m.mins)}`).join(', ')}`
    : 'Study time by subject: nothing planned yet';

  return (
    <section className="flex flex-wrap items-stretch gap-5">
      <div className="flex min-w-0 flex-[1_1_340px] flex-col justify-end">
        <p className="font-mono text-[12.5px] text-accent-text">Next 7 days · {range}</p>
        <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">Study routine</h1>
        <p className="max-w-[560px] text-muted-foreground">
          Drag study blocks from the backlog onto any of the next 7 days. Each day stacks its blocks from its start time, so you can see
          exactly when you will be studying.
        </p>
      </div>
      <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3.5 rounded-[18px] border bg-card p-5">
        <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div>
            <dt className="text-[12.5px] text-muted-foreground">Planned this week</dt>
            <dd className={statValue}>{formatDuration(planned)}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-muted-foreground">Completed</dt>
            <dd className={cn(statValue, 'text-accent-text')}>{formatDuration(done)}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-muted-foreground">Days scheduled</dt>
            <dd className={statValue}>{daysUsed}/7</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-muted-foreground">Daily goal</dt>
            <dd className="mt-0.5 flex items-center gap-1.5">
              <GoalButton onClick={() => shiftGoal(-1)} aria-label="Decrease daily goal">
                <Minus />
              </GoalButton>
              <span className="min-w-[52px] text-center font-display text-xl font-bold whitespace-nowrap sm:text-[22px]">
                {formatDuration(goal)}
              </span>
              <GoalButton onClick={() => shiftGoal(1)} aria-label="Increase daily goal">
                <Plus />
              </GoalButton>
            </dd>
          </div>
        </dl>
        <div role="img" aria-label={mixLabel} className="flex h-2.5 overflow-hidden rounded-full bg-secondary">
          {mix.map((m) => (
            <span
              key={m.id}
              className={cn('h-full border-r-2 border-card', m.tone.fill)}
              style={{ width: `${((m.mins / Math.max(planned, 1)) * 100).toFixed(2)}%` }}
            />
          ))}
        </div>
        {mix.length ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {mix.map((m) => (
              <span key={m.id} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <span className={cn('size-2.5 rounded-[3px]', m.tone.fill)} />
                {m.name} <span className="font-mono text-foreground">{formatDuration(m.mins)}</span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
