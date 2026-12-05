'use client';

import Link from 'next/link';
import { matchesQuery, normalize } from '@/lib/search';
import type { Tag } from '@/lib/types';
import { useSearch } from '@/components/layout/search-provider';

export function TopicGrid({ tags }: { tags: Tag[] }) {
  const { query } = useSearch();
  const visible = tags.filter((tag) => !query || matchesQuery(normalize(`${tag.id} ${tag.label}`), query));

  if (!visible.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
        No topic matches that search.
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
      {visible.map((tag) => (
        <li key={tag.id}>
          <Link
            href={`/topics/${tag.id}/`}
            className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-display text-lg font-semibold">{tag.label}</span>
              <span className="font-mono text-[13px] text-accent-text">{tag.count}</span>
            </span>
            <span className="flex flex-wrap gap-1.5">
              {tag.bySubject.map((s) => (
                <span key={s.subject} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
                  {s.name} · {s.count}
                </span>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
