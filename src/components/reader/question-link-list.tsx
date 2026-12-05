'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { DIFFICULTY_LABEL, DIFFICULTY_PILL } from '@/lib/difficulty';
import type { QuestionIndexItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { InlineCode } from '@/components/common/inline-code';

export function QuestionLinkList({ items, action }: { items: QuestionIndexItem[]; action?: (item: QuestionIndexItem) => React.ReactNode }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-2 rounded-2xl border border-border bg-card pr-2 transition-colors hover:border-primary"
        >
          <Link
            href={`/subjects/${item.subject}/#${item.id}`}
            className="flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-2xl px-5 py-3"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-display leading-snug font-semibold">
                <InlineCode text={item.title} />
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] text-muted-foreground">{item.subjectName}</span>
                <span className={cn('rounded-full px-2 py-px text-[11.5px] font-semibold', DIFFICULTY_PILL[item.difficulty])}>
                  {DIFFICULTY_LABEL[item.difficulty]}
                </span>
              </span>
            </span>
            <ArrowUpRight className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
          {action?.(item)}
        </li>
      ))}
    </ul>
  );
}
