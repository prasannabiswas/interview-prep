'use client';

import { Clock } from 'lucide-react';
import { customSubjectName, formatDuration } from '@/lib/routine';
import { type RoutineBlock, addBlock, removeBlock, removeCustomSubject } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BlockCard } from './block-card';
import { BlockFields, useBlockDraft } from './block-fields';
import type { RoutineSubject, SubjectInfo } from './subject-tones';
import type { BoardDnd } from './use-board-dnd';

type BacklogColumnProps = {
  blocks: RoutineBlock[];
  subjects: RoutineSubject[];
  custom: RoutineSubject[];
  subjectOf: (id: string) => SubjectInfo;
  dnd: BoardDnd;
  onEdit: (id: string) => void;
};

export function BacklogColumn({ blocks, subjects, custom, subjectOf, dnd, onEdit }: BacklogColumnProps) {
  const draft = useBlockDraft({ title: '', subject: subjects[0]?.id ?? '', mins: 45 }, subjects, custom);
  const total = blocks.reduce((sum, b) => sum + b.mins, 0);
  const customName = customSubjectName(draft.subject);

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
          const block = draft.submit();
          if (!block) return;
          addBlock(block);
          draft.setTitle('');
        }}
        className="flex flex-col gap-2 rounded-xl bg-secondary p-3"
      >
        <BlockFields draft={draft} titleLabel="New study block" />
        {customName ? (
          <button
            type="button"
            onClick={() => {
              removeCustomSubject(customName);
              draft.setSubject(subjects[0]?.id ?? '');
            }}
            className="self-start text-[12.5px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Remove “{customName}” from your subjects
          </button>
        ) : null}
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
            onEdit={() => onEdit(block.id)}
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
