'use client';

import Link from 'next/link';
import { BookmarkX } from 'lucide-react';
import { toggleSaved } from '@/lib/progress-store';
import { matchesQuery } from '@/lib/search';
import type { QuestionIndexItem } from '@/lib/types';
import { useMounted } from '@/hooks/use-mounted';
import { useProgress } from '@/hooks/use-progress';
import { Button } from '@/components/ui/button';
import { useSearch } from '@/components/layout/search-provider';
import { QuestionLinkList } from './question-link-list';

export function SavedList({ index }: { index: QuestionIndexItem[] }) {
  const mounted = useMounted();
  const { query } = useSearch();
  const { saved } = useProgress();
  const savedItems = index.filter((item) => saved[item.id]);
  const visible = savedItems.filter((item) => !query || matchesQuery(item.searchText, query));

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-[20px] border border-border bg-card p-6 sm:p-7">
        <p className="font-mono text-[12.5px] text-accent-text">{mounted ? savedItems.length : '–'} saved</p>
        <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">
          Saved for revision
        </h1>
        <p className="max-w-[600px] text-muted-foreground">
          Questions you bookmarked with “Save for revision”. They are stored in this browser only.
        </p>
      </section>

      {!mounted ? null : savedItems.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
          <p>Nothing saved yet. Open any question and choose “Save for revision”.</p>
          <Button asChild variant="outline">
            <Link href="/">Back to overview</Link>
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
          No saved question matches that search.
        </div>
      ) : (
        <QuestionLinkList
          items={visible}
          action={(item) => (
            <button
              type="button"
              onClick={() => toggleSaved(item.id)}
              aria-label={`Remove “${item.title}” from saved`}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <BookmarkX className="size-[18px]" />
            </button>
          )}
        />
      )}
    </div>
  );
}
