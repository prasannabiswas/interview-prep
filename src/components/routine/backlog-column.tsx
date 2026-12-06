'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import { DURATIONS, formatDuration } from '@/lib/routine';
import { type RoutineBlock, addBlock, removeBlock } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BlockCard } from './block-card';
import type { RoutineSubject, SubjectInfo } from './subject-tones';
import type { BoardDnd } from './use-board-dnd';

type BacklogColumnProps = {
  blocks: RoutineBlock[];
  subjects: RoutineSubject[];
  subjectOf: (id: string) => SubjectInfo;
  dnd: BoardDnd;
};

const label = 'flex flex-col gap-1 text-[12.5px] font-semibold text-muted-foreground';
const field = 'h-10 rounded-[9px] border bg-card px-3 text-sm font-normal text-foreground';

export function BacklogColumn({ blocks, subjects, subjectOf, dnd }: BacklogColumnProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]?.id ?? '');
  const [mins, setMins] = useState(45);
  const total = blocks.reduce((sum, b) => sum + b.mins, 0);

  return (
    <section
      aria-labelledby="backlog-heading"
      {...dnd.dropProps(null)}
      className={cn(
        'flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 rounded-[18px] border bg-card p-4 lg:max-w-[320px]',
        dnd.isOver(null) && 'border-dashed border-primary'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="backlog-heading" className="font-display text-lg font-bold">
          Backlog{' '}
          <span className="font-mono text-[13px] font-medium text-muted-foreground">
            {blocks.length} · {formatDuration(total)}
          </span>
        </h2>
        {dnd.selected ? (
          <Button size="sm" onClick={() => dnd.moveSelectedTo(null)}>
            Move here
          </Button>
        ) : null}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = title.trim();
          if (!trimmed) return;
          addBlock({ title: trimmed, subject, mins });
          setTitle('');
        }}
        className="flex flex-col gap-2 rounded-xl bg-secondary p-3"
      >
        <label className={label}>
          New study block
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Revise React hooks"
            className={field}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className={label}>
            Subject
            <select value={subject} onChange={(event) => setSubject(event.target.value)} className={cn(field, 'px-2')}>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Duration
            <select value={mins} onChange={(event) => setMins(Number(event.target.value))} className={cn(field, 'px-2')}>
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {formatDuration(d)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Button type="submit" className="h-10 rounded-[9px] font-semibold">
          Add to backlog
        </Button>
      </form>

      <div className="flex flex-col gap-2">
        {blocks.map((block) => (
          <BlockCard
            key={block.id}
            block={block}
            subject={subjectOf(block.subject)}
            label={block.id}
            meta={
              <>
                <Clock className="size-3.5" aria-hidden="true" />
                {formatDuration(block.mins)}
              </>
            }
            dnd={dnd}
            onRemove={() => removeBlock(block.id)}
          />
        ))}
        {blocks.length === 0 ? (
          <div className="rounded-xl border border-dashed px-3 py-5 text-center text-[13.5px] text-muted-foreground">
            Backlog is clear. Add a block above or drag one back here.
          </div>
        ) : null}
      </div>
    </section>
  );
}
