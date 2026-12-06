'use client';

import { useState } from 'react';
import { customSubjectId, dateKey, formatDayRange, rollOver, scheduleDay, weekFrom } from '@/lib/routine';
import { useRoutine, useToday } from '@/hooks/use-routine';
import { Button } from '@/components/ui/button';
import { BacklogColumn } from './backlog-column';
import { BlockEditor } from './block-editor';
import { DayColumn, type DayPlan } from './day-column';
import { RoutineHeader } from './routine-header';
import { type RoutineSubject, subjectLookup } from './subject-tones';
import { useBoardDnd } from './use-board-dnd';

export function RoutineBoard({ subjects }: { subjects: RoutineSubject[] }) {
  const today = useToday();
  const routine = useRoutine();
  const dnd = useBoardDnd();
  const [editor, setEditor] = useState<{ id: string; open: boolean; key: number } | null>(null);

  if (!today) return <main id="main" className="min-h-[760px]" />;

  const custom = routine.customSubjects.map((name) => ({ id: customSubjectId(name), name }));
  const subjectOf = subjectLookup([...subjects, ...custom]);
  const blocks = rollOver(routine.blocks, today);
  const week = weekFrom(today);
  const days: DayPlan[] = week.map((date, offset) => {
    const key = dateKey(date);
    const start = routine.starts[date.getDay()] ?? 600;
    const slots = scheduleDay(
      blocks.filter((b) => b.date === key),
      start
    );
    return { key, date, offset, start, slots, mins: slots.reduce((sum, s) => sum + s.block.mins, 0) };
  });

  const planned = days.flatMap((d) => d.slots.map((s) => s.block));
  const minsBySubject = new Map<string, number>();
  for (const b of planned) minsBySubject.set(b.subject, (minsBySubject.get(b.subject) ?? 0) + b.mins);
  const mix = [...minsBySubject].map(([id, mins]) => ({ id, mins, ...subjectOf(id) })).sort((a, b) => b.mins - a.mins);
  const selectedBlock = blocks.find((b) => b.id === dnd.selected);
  const openEditor = (id: string) => setEditor((e) => ({ id, open: true, key: (e?.key ?? 0) + 1 }));
  const editing = blocks.find((b) => b.id === editor?.id);
  const placement = days.flatMap((d) =>
    d.slots.filter((s) => s.block.id === editor?.id).map(({ from, to }) => ({ date: d.date, from, to }))
  )[0];

  return (
    <main id="main" className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 py-6 sm:px-6">
      <RoutineHeader
        range={formatDayRange(week)}
        planned={planned.reduce((sum, b) => sum + b.mins, 0)}
        done={planned.filter((b) => b.done).reduce((sum, b) => sum + b.mins, 0)}
        daysUsed={days.filter((d) => d.slots.length).length}
        goal={routine.goal}
        mix={mix}
      />

      {selectedBlock ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-primary bg-accent-soft px-4 py-3 text-accent-text"
        >
          <span className="text-sm font-medium">Moving “{selectedBlock.title}”: pick a day below, or the backlog.</span>
          <Button variant="outline" size="sm" onClick={dnd.clearSelection} className="border-primary text-accent-text hover:bg-transparent">
            Cancel
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-start gap-4">
        <BacklogColumn
          blocks={blocks.filter((b) => b.date === null)}
          subjects={subjects}
          custom={custom}
          subjectOf={subjectOf}
          dnd={dnd}
          onEdit={openEditor}
        />
        <section aria-label="Next 7 days" className="min-w-0 flex-[999_1_640px] scrollbar-thin overflow-x-auto pb-1.5">
          <div className="grid min-w-[1430px] grid-cols-[repeat(7,minmax(196px,1fr))] gap-3">
            {days.map((day) => (
              <DayColumn key={day.key} day={day} goal={routine.goal} dnd={dnd} subjectOf={subjectOf} onEdit={openEditor} />
            ))}
          </div>
        </section>
      </div>

      <BlockEditor
        key={editor?.key}
        block={editing}
        placement={placement}
        open={editor?.open ?? false}
        subjects={subjects}
        custom={custom}
        onClose={() => setEditor((e) => e && { ...e, open: false })}
      />
    </main>
  );
}
