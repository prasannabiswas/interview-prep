'use client';

import { formatClockRange, formatDayMonth, formatWeekday } from '@/lib/routine';
import { type RoutineBlock, updateBlock } from '@/lib/routine-store';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { BlockFields, useBlockDraft } from './block-fields';
import type { RoutineSubject } from './subject-tones';

type BlockPlacement = { date: Date; from: number; to: number };

type BlockEditorProps = {
  block: RoutineBlock | undefined;
  placement: BlockPlacement | undefined;
  open: boolean;
  subjects: RoutineSubject[];
  custom: RoutineSubject[];
  onClose: () => void;
};

export function BlockEditor({ block, placement, open, subjects, custom, onClose }: BlockEditorProps) {
  const where = placement
    ? `${formatWeekday(placement.date)} ${formatDayMonth(placement.date)}, ${formatClockRange(placement.from, placement.to)}`
    : 'In the backlog';

  return (
    <Sheet
      open={open && block !== undefined}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent side="right" className="gap-0 bg-background p-0">
        <div className="border-b border-border px-5 py-4 pr-16">
          <SheetTitle>Edit block</SheetTitle>
          <SheetDescription>{block ? `${block.id} · ${where}` : where}</SheetDescription>
        </div>
        {block ? <EditForm block={block} subjects={subjects} custom={custom} onDone={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

type EditFormProps = {
  block: RoutineBlock;
  subjects: RoutineSubject[];
  custom: RoutineSubject[];
  onDone: () => void;
};

function EditForm({ block, subjects, custom, onDone }: EditFormProps) {
  const draft = useBlockDraft(block, subjects, custom);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const changes = draft.submit();
        if (!changes) return;
        updateBlock(block.id, changes);
        onDone();
      }}
      className="flex flex-1 scrollbar-thin flex-col gap-3 overflow-y-auto px-5 py-5"
    >
      <BlockFields draft={draft} titleLabel="Title" autoFocus />
      <div className="mt-2 flex gap-2">
        <Button type="submit" className="h-10 flex-1 rounded-[9px] font-semibold">
          Save changes
        </Button>
        <Button type="button" variant="outline" onClick={onDone} className="h-10 rounded-[9px]">
          Cancel
        </Button>
      </div>
    </form>
  );
}
