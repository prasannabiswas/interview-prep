'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, Hash, Timer } from 'lucide-react';
import type { SubjectSummary } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useProgress } from '@/hooks/use-progress';

export type NavSubject = Pick<SubjectSummary, 'id' | 'name' | 'abbr' | 'total' | 'questionIds'>;

const sectionLabel = 'text-muted-foreground px-2.5 pt-2 pb-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase';

export function SubjectNav({ subjects }: { subjects: NavSubject[] }) {
  const pathname = usePathname();
  const { known, saved } = useProgress();

  const rows = subjects.map((subject) => {
    const knownCount = subject.questionIds.filter((id) => known[id]).length;
    return { ...subject, knownCount, pct: subject.total ? Math.round((knownCount / subject.total) * 100) : 0 };
  });
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const knownTotal = rows.reduce((sum, row) => sum + row.knownCount, 0);
  const overallPct = total ? Math.round((knownTotal / total) * 100) : 0;
  const savedCount = Object.keys(saved).length;

  const extraLinks = [
    { href: '/topics/', label: 'Browse by topic', icon: Hash, active: pathname.startsWith('/topics') },
    { href: '/saved/', label: 'Saved for revision', icon: Bookmark, active: pathname.startsWith('/saved'), count: savedCount },
    { href: '/quiz/', label: 'Quick MCQ', icon: Timer, active: false },
  ];

  return (
    <nav aria-label="Subjects" className="flex flex-col gap-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[12.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">Overall progress</span>
          <span className="font-mono text-[13px] text-accent-text">{overallPct}%</span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${overallPct}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {knownTotal} of {total} questions marked as known
        </p>
      </div>

      <div className="flex flex-col gap-0.5 rounded-2xl border border-border bg-card p-2">
        <div className={sectionLabel}>Subjects</div>
        {rows.map((row) => {
          const active = pathname.startsWith(`/subjects/${row.id}`);
          return (
            <Link
              key={row.id}
              href={`/subjects/${row.id}/`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[52px] items-center gap-3 rounded-[10px] px-2.5 py-2 transition-colors',
                active ? 'bg-secondary' : 'hover:bg-secondary/60'
              )}
            >
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-medium',
                  active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                )}
              >
                {row.abbr}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium">{row.name}</span>
                <span className="block text-[12.5px] text-muted-foreground">
                  {row.knownCount}/{row.total} known
                </span>
              </span>
              <span className="h-1 w-9 shrink-0 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                <span className="block h-full bg-primary" style={{ width: `${row.pct}%` }} />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col gap-0.5 rounded-2xl border border-border bg-card p-2">
        {extraLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link.active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-[10px] px-2.5 text-[14.5px] font-medium transition-colors',
              link.active ? 'bg-secondary' : 'hover:bg-secondary/60'
            )}
          >
            <link.icon className="size-[18px] text-muted-foreground" aria-hidden="true" />
            <span className="flex-1">{link.label}</span>
            {link.count ? <span className="font-mono text-[13px] text-accent-text">{link.count}</span> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
