'use client';

import { useId, useRef, useState } from 'react';
import { DURATIONS, customSubjectId, customSubjectName, formatDuration } from '@/lib/routine';
import { type RoutineBlock, addCustomSubject } from '@/lib/routine-store';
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
import type { RoutineSubject } from './subject-tones';

export type BlockDraft = Pick<RoutineBlock, 'title' | 'subject' | 'mins'>;

const NEW_SUBJECT = '+new';
const field = 'flex min-w-0 flex-col gap-1.5';
const label = 'text-[12.5px] font-semibold text-muted-foreground';
const menu = 'max-h-[min(18rem,var(--radix-select-content-available-height))]';

export function useBlockDraft(initial: BlockDraft, subjects: RoutineSubject[], custom: RoutineSubject[]) {
  const [title, setTitle] = useState(initial.title);
  const [subject, setSubject] = useState(initial.subject);
  const [mins, setMins] = useState(initial.mins);
  const [newName, setNewName] = useState('');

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

  /** Saves a typed "+ New subject…" first; null while the title or that name is empty. */
  const submit = (): BlockDraft | null => {
    const trimmed = title.trim();
    if (!trimmed) return null;
    const subjectId = subject === NEW_SUBJECT ? saveSubject() : subject;
    return subjectId ? { title: trimmed, subject: subjectId, mins } : null;
  };

  return { title, setTitle, subject, setSubject, mins, setMins, newName, setNewName, saveSubject, submit, subjects, custom };
}

type BlockFieldsProps = {
  draft: ReturnType<typeof useBlockDraft>;
  titleLabel: string;
  autoFocus?: boolean;
};

export function BlockFields({ draft, titleLabel, autoFocus }: BlockFieldsProps) {
  const { title, setTitle, subject, setSubject, mins, setMins, newName, setNewName, saveSubject, subjects, custom } = draft;
  const id = useId();
  const newSubjectRef = useRef<HTMLInputElement>(null);
  const addingSubject = subject === NEW_SUBJECT;
  const listed = addingSubject || [...subjects, ...custom].some((s) => s.id === subject);
  const yours = listed ? custom : [...custom, { id: subject, name: customSubjectName(subject) ?? subject }];
  const durations = DURATIONS.includes(mins) ? DURATIONS : [...DURATIONS, mins].sort((a, b) => a - b);

  return (
    <>
      <div className={field}>
        <Label htmlFor={`${id}-title`} className={label}>
          {titleLabel}
        </Label>
        <Input
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Revise React hooks"
          autoFocus={autoFocus}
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
              {yours.length ? (
                <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Your subjects</SelectLabel>
                    {yours.map((s) => (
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
              {durations.map((d) => (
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
    </>
  );
}
