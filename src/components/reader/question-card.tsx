'use client';

import Link from 'next/link';
import { Bookmark, Check, ChevronDown, Info, MessageSquareQuote } from 'lucide-react';
import { DIFFICULTY_LABEL, DIFFICULTY_PILL } from '@/lib/difficulty';
import { toggleKnown, toggleSaved } from '@/lib/progress-store';
import type { Difficulty } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { InlineCode } from '@/components/common/inline-code';

export type ReaderItem = {
  id: string;
  num: number;
  title: string;
  difficulty: Difficulty;
  tags: { id: string; label: string }[];
  note?: string;
  alsoAsked?: string;
  subject: string;
  subjectName: string;
  searchText: string;
  answer: React.ReactNode;
  body: React.ReactNode;
  followUps: { q: string; a: React.ReactNode }[];
};

type QuestionCardProps = {
  item: ReaderItem;
  known: boolean;
  saved: boolean;
};

export function QuestionCard({ item, known, saved }: QuestionCardProps) {
  return (
    <AccordionItem
      value={item.id}
      id={item.id}
      asChild
      className="group/card scroll-mt-28 overflow-hidden rounded-2xl border border-border bg-card transition-colors data-[state=open]:border-primary"
    >
      <li>
        <AccordionTrigger className="items-start gap-4 px-5 py-5 sm:px-[22px]">
          <span className="shrink-0 pt-[3px] font-mono text-[13px] text-muted-foreground">{String(item.num).padStart(2, '0')}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[17px] leading-[1.35] font-semibold sm:text-lg">
              <InlineCode text={item.title} />
            </span>
            <span className="mt-2.5 flex flex-wrap gap-1.5">
              <span className={cn('rounded-full px-[9px] py-[3px] text-xs font-semibold', DIFFICULTY_PILL[item.difficulty])}>
                {DIFFICULTY_LABEL[item.difficulty]}
              </span>
              {item.tags.map((tag) => (
                <span key={tag.id} className="rounded-full bg-secondary px-[9px] py-[3px] font-mono text-xs text-muted-foreground">
                  #{tag.id}
                </span>
              ))}
              {known ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-[9px] py-[3px] text-xs font-semibold text-accent-text">
                  <Check className="size-3" aria-hidden="true" />
                  Known
                </span>
              ) : null}
            </span>
          </span>
          <ChevronDown
            className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/card:rotate-180"
            aria-hidden="true"
          />
        </AccordionTrigger>
        <AccordionContent className="flex flex-col gap-3.5 px-5 pb-[22px] sm:pr-[22px] sm:pl-[58px]">
          <div className="h-px bg-border" />
          {item.alsoAsked ? (
            <p className="text-[13px] text-muted-foreground">
              Also asked as: <InlineCode text={item.alsoAsked} />
            </p>
          ) : null}
          {item.note ? (
            <p className="flex gap-2.5 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-[13.5px] leading-relaxed text-foreground-2">
              <Info className="mt-0.5 size-4 shrink-0 text-medium" aria-hidden="true" />
              <span>
                <InlineCode text={item.note} />
              </span>
            </p>
          ) : null}
          <div className="text-xs font-semibold tracking-[0.06em] text-accent-text uppercase">Answer</div>
          <div className="[&_.answer-prose]:text-[15.5px]">{item.answer}</div>
          {item.body}
          {item.followUps.length ? <FollowUps items={item.followUps} /> : null}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button variant={known ? 'soft' : 'default'} onClick={() => toggleKnown(item.id)} aria-pressed={known}>
              {known ? <Check aria-hidden="true" /> : null}
              {known ? 'Marked as known' : 'Mark as known'}
            </Button>
            <Button variant="outline" onClick={() => toggleSaved(item.id)} aria-pressed={saved}>
              <Bookmark className={cn(saved && 'fill-current')} aria-hidden="true" />
              {saved ? 'Saved' : 'Save for revision'}
            </Button>
            <span className="ml-auto flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/topics/${tag.id}/`}
                  className="rounded-md px-1 font-mono text-xs text-muted-foreground underline-offset-4 hover:text-accent-text hover:underline"
                >
                  #{tag.label}
                </Link>
              ))}
            </span>
          </div>
        </AccordionContent>
      </li>
    </AccordionItem>
  );
}

function FollowUps({ items }: { items: ReaderItem['followUps'] }) {
  return (
    <section aria-label="Likely follow-up questions" className="mt-2 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <MessageSquareQuote className="size-4 text-accent-text" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-[0.06em] text-accent-text uppercase">Likely follow-ups</span>
        <span className="rounded-full border border-border px-2 py-px text-[11px] text-muted-foreground">Beyond the doc</span>
      </div>
      <ol className="flex flex-col gap-2">
        {items.map((followUp, i) => (
          <li key={followUp.q}>
            <details className="group/fu rounded-xl border border-border bg-secondary/40">
              <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 rounded-xl px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                <span className="pt-px font-mono text-xs text-muted-foreground">Q{i + 1}</span>
                <span className="min-w-0 flex-1 text-[14.5px] font-medium text-foreground">
                  <InlineCode text={followUp.q} />
                </span>
                <span className="shrink-0 pt-px text-xs text-muted-foreground group-open/fu:hidden">Show answer</span>
                <ChevronDown
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open/fu:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-4 pb-3.5 sm:pl-[52px] [&_.answer-prose]:text-[14.5px]">{followUp.a}</div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
