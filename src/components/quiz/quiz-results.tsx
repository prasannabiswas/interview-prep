'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Minus, X } from 'lucide-react';
import { DIFFICULTY_LABEL } from '@/lib/difficulty';
import { type Answer, LETTERS, statusOf } from '@/lib/quiz';
import type { Mcq } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { InlineCode } from '@/components/common/inline-code';
import { panel, pill } from './quiz-styles';
import { ScoreRing } from './score-ring';

type QuizResultsProps = {
  questions: Mcq[];
  answers: Record<number, Answer>;
  subjectName: (id: string) => string;
  timer: boolean;
  onRetry: () => void;
  onNew: () => void;
};

export function QuizResults({ questions, answers, subjectName, timer, onRetry, onNew }: QuizResultsProps) {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');

  const rows = questions.map((mcq, i) => ({ mcq, num: i + 1, answer: answers[i], status: statusOf(mcq, answers[i]) }));
  const total = rows.length;
  const correct = rows.filter((r) => r.status === 'ok').length;
  const wrong = rows.filter((r) => r.status === 'bad').length;
  const missed = total - correct;
  const pct = total ? Math.round((correct / total) * 100) : 0;

  const bySubject = Object.values(
    rows.reduce<Record<string, { id: string; name: string; correct: number; total: number }>>((acc, row) => {
      const entry = (acc[row.mcq.subject] ??= { id: row.mcq.subject, name: subjectName(row.mcq.subject), correct: 0, total: 0 });
      entry.total += 1;
      if (row.status === 'ok') entry.correct += 1;
      return acc;
    }, {})
  ).map((s) => ({ ...s, pct: Math.round((s.correct / s.total) * 100) }));
  const weakest = [...bySubject].sort((a, b) => a.pct - b.pct)[0];
  const onlySubject = bySubject.length === 1 ? bySubject[0] : undefined;

  const headline =
    pct >= 80 ? 'Great work — interview ready' : pct >= 50 ? 'Solid round, a few gaps to close' : 'Keep going — review and retry';
  const review = rows.filter((r) => filter === 'all' || r.status !== 'ok');

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-5 px-4 pt-8 pb-12 sm:px-6">
      <section className={cn(panel, 'flex flex-wrap items-center gap-8 p-6 sm:p-7')}>
        <ScoreRing pct={pct} correct={correct} total={total} />
        <div className="min-w-0 flex-[1_1_320px]">
          <p className="font-mono text-[12.5px] text-accent-text">
            {onlySubject ? `Single subject · ${onlySubject.name}` : `Mixed round · ${bySubject.length} subjects`}
          </p>
          <h1 className="mt-1.5 mb-1.5 font-display text-[30px] leading-[1.15] font-bold tracking-[-0.02em] sm:text-[36px]">{headline}</h1>
          <p className="text-muted-foreground">
            You answered {correct} of {total} correctly{timer ? ' with the timer on.' : '.'}
          </p>
          <div className="mt-[18px] flex flex-wrap gap-2">
            <Button onClick={onRetry} disabled={missed === 0}>
              Retry {missed} missed
            </Button>
            <Button variant="outline" onClick={onNew}>
              New quiz
            </Button>
            {weakest ? (
              <Button asChild variant="outline">
                <Link href={`/subjects/${weakest.id}/`}>Review in Q&amp;A</Link>
              </Button>
            ) : null}
          </div>
        </div>
        <dl className="grid flex-[1_1_260px] grid-cols-3 gap-2.5">
          {[
            { label: 'Correct', value: correct, className: 'text-accent-text' },
            { label: 'Wrong', value: wrong, className: 'text-bad-text' },
            { label: 'Skipped', value: total - correct - wrong, className: '' },
          ].map((tile) => (
            <div key={tile.label} className="rounded-xl bg-secondary p-3.5">
              <dt className="text-[12.5px] text-muted-foreground">{tile.label}</dt>
              <dd className={cn('mt-0.5 font-display text-2xl font-bold', tile.className)}>{tile.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <section className={cn(panel, 'flex max-w-full min-w-0 flex-[1_1_300px] flex-col gap-4 p-6 lg:max-w-[380px]')}>
          <h2 className="font-display text-xl font-semibold">By subject</h2>
          {bySubject.map((s) => (
            <div key={s.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{s.name}</span>
                <span className="font-mono text-muted-foreground">
                  {s.correct}/{s.total}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary" style={{ width: `${s.pct}%` }} />
              </div>
            </div>
          ))}
          <p className="border-t border-border pt-3.5 text-[13.5px] text-muted-foreground">
            {bySubject.length > 1 && weakest
              ? `Weakest area: ${weakest.name}. Try a single-subject drill on it next.`
              : 'Retry the missed questions to lock them in.'}
          </p>
        </section>

        <section className={cn(panel, 'flex min-w-0 flex-[999_1_520px] flex-col gap-3.5 p-6')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">Review answers</h2>
            <div className="flex gap-1.5" role="group" aria-label="Filter answers">
              {(['all', 'missed'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn(pill(filter === f), 'h-9')}
                >
                  {f === 'all' ? 'All' : 'Missed'}
                </button>
              ))}
            </div>
          </div>
          {review.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">Nothing missed. Every answer was correct.</p>
          ) : (
            <ol className="flex flex-col gap-2.5">
              {review.map(({ mcq, num, answer, status }) => (
                <li key={mcq.id} className="flex items-start gap-3.5 rounded-[14px] bg-secondary p-4">
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full text-background',
                      status === 'ok' ? 'bg-primary' : status === 'bad' ? 'bg-bad' : 'bg-muted-foreground'
                    )}
                  >
                    {status === 'ok' ? (
                      <Check className="size-4" strokeWidth={3} aria-label="Correct" />
                    ) : status === 'bad' ? (
                      <X className="size-4" strokeWidth={3} aria-label="Incorrect" />
                    ) : (
                      <Minus className="size-4" strokeWidth={3} aria-label="Skipped" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs text-muted-foreground">
                      Q{num} · {subjectName(mcq.subject)} · {DIFFICULTY_LABEL[mcq.difficulty]}
                    </div>
                    <div className="mt-0.5 text-[15px] font-semibold">
                      <InlineCode text={mcq.q} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px]">
                      {status === 'bad' && typeof answer === 'number' ? (
                        <span className="text-bad-text">
                          Your answer: {LETTERS[answer]}. <InlineCode text={mcq.options[answer] ?? ''} />
                        </span>
                      ) : null}
                      <span className="text-accent-text">
                        Correct: {LETTERS[mcq.answer]}. <InlineCode text={mcq.options[mcq.answer] ?? ''} />
                      </span>
                      {mcq.ref ? (
                        <Link
                          href={`/subjects/${mcq.subject}/#${mcq.ref}`}
                          className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                        >
                          Read the answer
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
