'use client';

import { useId, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { DURATIONS, customSubjectId, customSubjectName, formatDuration } from '@/lib/routine';
import { type RoutineBlock, addBlock, addCustomSubject, removeBlock, removeCustomSubject } from '@/lib/routine-store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
const field = 'flex min-w-0 flex-col gap-1.5';
const label = 'text-[12.5px] font-semibold text-muted-foreground';
const menu = 'max-h-[min(18rem,var(--radix-select-content-available-height))]';

export function BacklogColumn({ blocks, subjects, custom, subjectOf, dnd }: BacklogColumnProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [mins, setMins] = useState(45);
  const id = useId();
  const newSubjectRef = useRef<HTMLInputElement>(null);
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
        <div className={field}>
          <Label htmlFor={`${id}-title`} className={label}>
            New study block
          </Label>
          <Input
            id={`${id}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Revise React hooks"
          />
        </div>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
          <div className={field}>
            <Label htmlFor={`${id}-subject`} className={label}>
              Subject
            </Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger id={`${id}-subject`} className="px-2.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                className={menu}
                onCloseAutoFocus={(event) => {
                  if (!addingSubject) return;
                  event.preventDefault();
                  newSubjectRef.current?.focus();
                }}
              >
                <SelectGroup>
                  <SelectLabel>BisDeck subjects</SelectLabel>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                {custom.length ? (
                  <>
                    <SelectSeparator />
                    <SelectGroup>
                      <SelectLabel>Your subjects</SelectLabel>
                      {custom.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </>
                ) : null}
                <SelectSeparator />
                <SelectItem value={NEW_SUBJECT}>+ New subject…</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className={field}>
            <Label htmlFor={`${id}-mins`} className={label}>
              Duration
            </Label>
            <Select value={String(mins)} onValueChange={(value) => setMins(Number(value))}>
              <SelectTrigger id={`${id}-mins`} className="px-2.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={menu}>
                {DURATIONS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {formatDuration(d)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {addingSubject ? (
          <div className="flex items-end gap-2">
            <div className={cn(field, 'flex-1')}>
              <Label htmlFor={`${id}-new-subject`} className={label}>
                New subject
              </Label>
              <Input
                ref={newSubjectRef}
                id={`${id}-new-subject`}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  saveSubject();
                }}
                maxLength={40}
                placeholder="e.g. Kubernetes"
              />
            </div>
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
