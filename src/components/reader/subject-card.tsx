'use client';

import Link from 'next/link';
import type { SubjectSummary } from '@/lib/types';

export type CardSubject = Pick<SubjectSummary, 'id' | 'name' | 'abbr' | 'blurb' | 'total' | 'counts' | 'questionIds'>;

export function SubjectCard({ subject, known }: { subject: CardSubject; known: Record<string, true> }) {
  const knownCount = subject.questionIds.filter((id) => known[id]).length;
  const pct = subject.total ? Math.round((knownCount / subject.total) * 100) : 0;
  const split = (['easy', 'medium', 'hard'] as const).map((level) => ({
    level,
    share: subject.total ? (subject.counts[level] / subject.total) * 100 : 0,
  }));

  return (
    <Link
      href={`/subjects/${subject.id}/`}
      className="group flex flex-col gap-4 rounded-[20px] border border-border bg-card p-5 transition-colors hover:border-primary"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-secondary font-mono text-[13px] font-medium text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          {subject.abbr}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight font-semibold">{subject.name}</span>
          <span className="font-mono text-[12.5px] text-muted-foreground">{subject.total} questions</span>
        </span>
      </div>
      <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">{subject.blurb}</p>
      <div className="mt-auto flex flex-col gap-2.5">
        <div
          className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"
          aria-label={`${subject.counts.easy} easy, ${subject.counts.medium} medium, ${subject.counts.hard} hard`}
        >
          {split.map(({ level, share }) =>
            share ? (
              <span
                key={level}
                className={level === 'easy' ? 'bg-easy' : level === 'medium' ? 'bg-medium' : 'bg-hard'}
                style={{ width: `${share}%` }}
              />
            ) : null
          )}
        </div>
        <div className="flex items-center justify-between text-[12.5px]">
          <span className="text-muted-foreground">
            {knownCount}/{subject.total} known
          </span>
          <span className="font-mono text-accent-text">{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </Link>
  );
}
