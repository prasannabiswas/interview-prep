'use client';

import { useEffect, useMemo, useState } from 'react';
import { setLastSubject } from '@/lib/progress-store';
import { matchesQuery } from '@/lib/search';
import { useProgress } from '@/hooks/use-progress';
import { Accordion } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { useSearch } from '@/components/layout/search-provider';
import { DifficultyFilter, type Level } from './difficulty-filter';
import { QuestionCard, type ReaderItem } from './question-card';

type ReaderViewProps = {
  title: string;
  blurb: string;
  items: ReaderItem[];
  cheatSheet?: React.ReactNode;
  footer?: React.ReactNode;
  groupBySubject?: boolean;
  trackSubject?: string;
  extra?: boolean;
};

export function ReaderView({
  title,
  blurb,
  items,
  cheatSheet,
  footer,
  groupBySubject = false,
  trackSubject,
  extra = false,
}: ReaderViewProps) {
  const { query } = useSearch();
  const { known, saved } = useProgress();
  const [level, setLevel] = useState<Level>('all');
  const [open, setOpen] = useState<string[]>([]);

  useEffect(() => {
    if (trackSubject) setLastSubject(trackSubject);
  }, [trackSubject]);

  useEffect(() => {
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id || !items.some((item) => item.id === id)) return;
      setLevel('all');
      setOpen((prev) => (prev.includes(id) ? prev : [...prev, id]));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    };
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, [items]);

  const counts = useMemo(
    () => ({
      easy: items.filter((i) => i.difficulty === 'easy').length,
      medium: items.filter((i) => i.difficulty === 'medium').length,
      hard: items.filter((i) => i.difficulty === 'hard').length,
    }),
    [items]
  );

  const visible = items.filter(
    (item) => (level === 'all' || item.difficulty === level) && (!query || matchesQuery(item.searchText, query))
  );

  const groups = groupBySubject
    ? visible.reduce<{ subject: string; name: string; items: ReaderItem[] }[]>((acc, item) => {
        const last = acc.at(-1);
        if (last?.subject === item.subject) last.items.push(item);
        else acc.push({ subject: item.subject, name: item.subjectName, items: [item] });
        return acc;
      }, [])
    : [{ subject: '', name: '', items: visible }];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-end justify-between gap-6 rounded-[20px] border border-border bg-card p-6 sm:p-7">
        <div className="min-w-0 flex-[1_1_320px]">
          <p className="font-mono text-[12.5px] text-accent-text">
            {items.length} questions · {counts.easy} easy · {counts.medium} medium · {counts.hard} hard
          </p>
          <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">{title}</h1>
          <p className="max-w-[560px] text-muted-foreground">{blurb}</p>
          {extra ? (
            <p className="mt-3 inline-flex rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
              Added beyond the doc
            </p>
          ) : null}
        </div>
        <DifficultyFilter value={level} onChange={setLevel} />
      </section>

      {cheatSheet}

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing {visible.length} of {items.length}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setOpen(visible.map((item) => item.id))}>
            Expand all
          </Button>
          <Button variant="outline" onClick={() => setOpen([])}>
            Collapse all
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
          No questions match that search. Try another keyword or clear the difficulty filter.
        </div>
      ) : (
        <Accordion type="multiple" value={open} onValueChange={setOpen} className="flex flex-col gap-7">
          {groups.map((group) => (
            <section key={group.subject || 'all'} aria-label={group.name || undefined} className="flex flex-col gap-3">
              {group.name ? (
                <h2 className="flex items-baseline gap-2 px-1 font-display text-xl font-semibold">
                  {group.name}
                  <span className="font-mono text-[13px] font-normal text-muted-foreground">{group.items.length}</span>
                </h2>
              ) : null}
              <ol className="flex flex-col gap-3">
                {group.items.map((item) => (
                  <QuestionCard key={item.id} item={item} known={!!known[item.id]} saved={!!saved[item.id]} />
                ))}
              </ol>
            </section>
          ))}
        </Accordion>
      )}

      {footer}
    </div>
  );
}
