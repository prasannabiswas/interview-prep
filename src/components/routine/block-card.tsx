'use client';

import { Check, Move, Pencil, X } from 'lucide-react';
import type { RoutineBlock } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import type { SubjectInfo } from './subject-tones';
import type { BoardDnd } from './use-board-dnd';

type BlockCardProps = {
  block: RoutineBlock;
  subject: SubjectInfo;
  label: string;
  meta: React.ReactNode;
  dnd: BoardDnd;
  onEdit: () => void;
  onToggleDone?: () => void;
  onRemove?: () => void;
};

function IconButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-pressed:bg-accent-soft aria-pressed:text-accent-text [&_svg]:size-4',
        className
      )}
      {...props}
    />
  );
}

export function BlockCard({ block, subject, label, meta, dnd, onEdit, onToggleDone, onRemove }: BlockCardProps) {
  const selected = dnd.selected === block.id;

  return (
    <article
      {...dnd.dragProps(block.id)}
      {...dnd.dropProps(block.date, block.id)}
      className={cn(
        'flex cursor-grab flex-col gap-2 rounded-xl border bg-raised px-2.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.12)] active:cursor-grabbing',
        selected && 'border-primary shadow-[0_0_0_3px_var(--accent-soft)]',
        dnd.dragging === block.id && 'opacity-40',
        dnd.isOverCard(block.id) && 'shadow-[0_-3px_0_0_var(--primary)]'
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-[11.5px] text-muted-foreground">{label}</span>
        <div className="flex gap-0.5">
          <IconButton onClick={() => dnd.toggleSelect(block.id)} aria-label={`Move ${block.title}`} aria-pressed={selected}>
            <Move />
          </IconButton>
          {onRemove ? (
            <IconButton onClick={onRemove} aria-label={`Delete ${block.title}`}>
              <X />
            </IconButton>
          ) : null}
        </div>
      </div>
      <div className="flex items-start gap-2">
        {onToggleDone ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={block.done}
            aria-label={`Mark ${block.title} done`}
            onClick={onToggleDone}
            className={cn(
              'mt-px flex size-5 flex-none items-center justify-center rounded-md',
              block.done ? 'bg-primary text-primary-foreground' : 'border-[1.5px] border-muted-foreground'
            )}
          >
            {block.done ? <Check className="size-3" strokeWidth={3.5} aria-hidden="true" /> : null}
          </button>
        ) : null}
        <span className={cn('text-sm leading-snug font-semibold wrap-anywhere', block.done && 'text-muted-foreground line-through')}>
          {block.title}
        </span>
        <IconButton onClick={onEdit} aria-label={`Edit ${block.title}`} className="-my-1 ml-auto shrink-0">
          <Pencil />
        </IconButton>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
        <span
          className={cn(
            'inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
            subject.tone.text
          )}
        >
          {subject.name}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground">{meta}</span>
      </div>
    </article>
  );
}
