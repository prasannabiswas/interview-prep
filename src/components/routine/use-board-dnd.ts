'use client';

import { type DragEvent, useRef, useState } from 'react';
import { moveBlock } from '@/lib/routine-store';
import { useHotkey } from '@/hooks/use-hotkey';

const BACKLOG = 'backlog';

/** Native drag and drop, plus pick-then-place ("Move" then "Move here") for touch and keyboard users. */
export function useBoardDnd() {
  const dragId = useRef<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [overZone, setOverZone] = useState<string | null>(null);
  const [overCard, setOverCard] = useState<string | null>(null);

  useHotkey(['Escape'], () => setSelected(null), selected !== null);

  const end = () => {
    dragId.current = null;
    setDragging(null);
    setOverZone(null);
    setOverCard(null);
  };

  return {
    dragging,
    selected,
    isOver: (date: string | null) => dragging !== null && overZone === (date ?? BACKLOG),
    isOverCard: (id: string) => dragging !== null && dragging !== id && overCard === id,
    dragProps: (id: string) => ({
      draggable: true,
      onDragStart: (event: DragEvent) => {
        dragId.current = id;
        event.dataTransfer.setData('text/plain', id);
        event.dataTransfer.effectAllowed = 'move';
        setSelected(null);
        window.setTimeout(() => setDragging(id), 0);
      },
      onDragEnd: end,
    }),
    dropProps: (date: string | null, beforeId: string | null = null) => ({
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        if (beforeId) event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        setOverZone(date ?? BACKLOG);
        setOverCard(beforeId);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        event.stopPropagation();
        const id = dragId.current ?? event.dataTransfer.getData('text/plain');
        if (id && id !== beforeId) moveBlock(id, date, beforeId);
        end();
      },
    }),
    toggleSelect: (id: string) => setSelected((current) => (current === id ? null : id)),
    clearSelection: () => setSelected(null),
    moveSelectedTo: (date: string | null) => {
      if (selected) moveBlock(selected, date, null);
      setSelected(null);
    },
  };
}

export type BoardDnd = ReturnType<typeof useBoardDnd>;
