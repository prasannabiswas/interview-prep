'use client';

import Link from 'next/link';
import { ArrowRight, BookOpenCheck, Bookmark, CircleHelp, RotateCcw, Timer } from 'lucide-react';
import { toast } from 'sonner';
import { resetProgress } from '@/lib/progress-store';
import { matchesQuery } from '@/lib/search';
import type { QuestionIndexItem, Tag } from '@/lib/types';
import { useProgress } from '@/hooks/use-progress';
import { Button } from '@/components/ui/button';
import { useSearch } from '@/components/layout/search-provider';
import { QuestionLinkList } from './question-link-list';
import { type CardSubject, SubjectCard } from './subject-card';

type OverviewProps = {
  subjects: CardSubject[];
  tags: Tag[];
  index: QuestionIndexItem[];
  mcqCount: number;
};

export function OverviewDashboard({ subjects, tags, index, mcqCount }: OverviewProps) {
  const { query } = useSearch();
  const { known, saved, lastSubject, quizHistory } = useProgress();

  const total = index.length;
  const knownCount = index.filter((q) => known[q.id]).length;
  const savedCount = index.filter((q) => saved[q.id]).length;
  const lastQuiz = quizHistory[0];
  const continueSubject = subjects.find((s) => s.id === lastSubject) ?? subjects[0];

  if (query.trim()) {
    const results = index.filter((q) => matchesQuery(q.searchText, query));
    return (
      <div className="flex flex-col gap-4">
        <p className="px-1 text-sm text-muted-foreground" aria-live="polite">
          {results.length} {results.length === 1 ? 'question matches' : 'questions match'} “{query.trim()}”
        </p>
        {results.length ? (
          <QuestionLinkList items={results} />
        ) : (
          <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
            Nothing matches that search. Try a shorter keyword.
          </div>
        )}
      </div>
    );
  }

  const stats = [
    { label: 'Questions', value: total, icon: CircleHelp },
    {
      label: 'Marked as known',
      value: `${total ? Math.round((knownCount / total) * 100) : 0}%`,
      hint: `${knownCount} of ${total}`,
      icon: BookOpenCheck,
    },
    { label: 'Saved for revision', value: savedCount, icon: Bookmark, href: '/saved/' },
    {
      label: 'Last quiz',
      value: lastQuiz ? `${Math.round((lastQuiz.correct / lastQuiz.total) * 100)}%` : '—',
      hint: lastQuiz ? `${lastQuiz.correct} of ${lastQuiz.total} correct` : 'No quiz yet',
      icon: Timer,
      href: '/quiz/',
    },
  ];

  const onReset = () => {
    if (!window.confirm('Reset all known, saved and quiz progress? This cannot be undone.')) return;
    resetProgress();
    toast.success('Progress reset');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-6 rounded-[20px] border border-border bg-card p-6 sm:p-7">
        <div className="min-w-0 flex-[1_1_360px]">
          <p className="font-mono text-[12.5px] text-accent-text">
            {subjects.length} subjects · {total} questions · {tags.length} topics · {mcqCount} MCQs
          </p>
          <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">
            Interview prep
          </h1>
          <p className="max-w-[600px] text-muted-foreground">
            Read the answers subject by subject or topic by topic, mark what you know, save what needs another look, and test yourself with
            a quick MCQ round.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {continueSubject ? (
            <Button asChild size="lg">
              <Link href={`/subjects/${continueSubject.id}/`}>
                {lastSubject ? `Continue: ${continueSubject.name}` : `Start with ${continueSubject.name}`}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
          <Button asChild size="lg" variant="outline">
            <Link href="/quiz/">Quick MCQ</Link>
          </Button>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const content = (
            <>
              <dt className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                <stat.icon className="size-4" aria-hidden="true" />
                {stat.label}
              </dt>
              <dd className="mt-1 font-display text-[26px] leading-tight font-bold">{stat.value}</dd>
              {stat.hint ? <dd className="text-[12.5px] text-muted-foreground">{stat.hint}</dd> : null}
            </>
          );
          return stat.href ? (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary"
            >
              {content}
            </Link>
          ) : (
            <div key={stat.label} className="rounded-2xl border border-border bg-card p-4">
              {content}
            </div>
          );
        })}
      </dl>

      <section aria-labelledby="subjects-heading" className="flex flex-col gap-3">
        <h2 id="subjects-heading" className="px-1 font-display text-xl font-semibold">
          Subjects
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {subjects.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} known={known} />
          ))}
        </div>
      </section>

      <section aria-labelledby="topics-heading" className="flex flex-col gap-4 rounded-[20px] border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="topics-heading" className="font-display text-xl font-semibold">
              Study by topic
            </h2>
            <p className="text-[13.5px] text-muted-foreground">Topics cut across subjects, so one tag gathers every related answer.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/topics/">All topics</Link>
          </Button>
        </div>
        <ul className="flex flex-wrap gap-2">
          {tags.slice(0, 18).map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/topics/${tag.id}/`}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-secondary px-4 text-sm font-medium transition-colors hover:bg-accent-soft hover:text-accent-text"
              >
                {tag.label}
                <span className="font-mono text-xs text-muted-foreground">{tag.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex justify-end">
        <Button variant="ghost" onClick={onReset}>
          <RotateCcw aria-hidden="true" />
          Reset progress
        </Button>
      </div>
    </div>
  );
}
