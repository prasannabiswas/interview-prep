'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import { DURATIONS, customSubjectId, customSubjectName, formatDuration } from '@/lib/routine';
import { type RoutineBlock, addBlock, addCustomSubject, removeBlock, removeCustomSubject } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BlockCard } from './block-card';
import type { RoutineSubject, SubjectInfo } from './subject-tones';
import type { BoardDnd } from './use-board-dnd';

type BacklogColumnProps = {
  blocks: RoutineBlock[];
  subjects: RoutineSubject[];
  custom: RoutineSubject[];
  subjectOf: (id: string) => SubjectInfo;
  dnd: BoardDnd;
};

const NEW_SUBJECT = '+new';
const label = 'flex flex-col gap-1 text-[12.5px] font-semibold text-muted-foreground';
const field = 'h-10 min-w-0 rounded-[9px] border bg-card px-3 text-sm font-normal text-foreground';

export function BacklogColumn({ blocks, subjects, custom, subjectOf, dnd }: BacklogColumnProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [mins, setMins] = useState(45);
  const total = blocks.reduce((sum, b) => sum + b.mins, 0);
  const addingSubject = subject === NEW_SUBJECT;
  const customName = customSubjectName(subject);

  /** Reuses a subject whose name already exists (any case) instead of adding a duplicate. */
  const saveSubject = () => {
    const name = newName.trim();
    if (!name) return null;
    const known = [...subjects, ...custom].find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (!known) addCustomSubject(name);
    const id = known?.id ?? customSubjectId(name);
    setSubject(id);
    setNewName('');
    return id;
  };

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
          const subjectId = addingSubject ? saveSubject() : subject;
          if (!subjectId) return;
          addBlock({ title: trimmed, subject: subjectId, mins });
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
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
          <label className={label}>
            Subject
            <select value={subject} onChange={(event) => setSubject(event.target.value)} className={cn(field, 'px-2')}>
              <optgroup label="BisDeck subjects">
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              {custom.length ? (
                <optgroup label="Your subjects">
                  {custom.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              <option value={NEW_SUBJECT}>+ New subject…</option>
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
        {addingSubject ? (
          <div className="flex items-end gap-2">
            <label className={cn(label, 'min-w-0 flex-1')}>
              New subject
              <input
                type="text"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  saveSubject();
                }}
                maxLength={40}
                placeholder="e.g. Kubernetes"
                autoFocus
                className={field}
              />
            </label>
            <Button type="button" variant="outline" onClick={saveSubject} className="h-10 rounded-[9px]">
              Add
            </Button>
          </div>
        ) : null}
        {customName ? (
          <button
            type="button"
            onClick={() => {
              removeCustomSubject(customName);
              setSubject(subjects[0]?.id ?? '');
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
