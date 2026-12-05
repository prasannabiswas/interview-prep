'use client';

import { ArrowRight, Check, Timer, X } from 'lucide-react';
import { DIFFICULTY_LABEL, DIFFICULTY_PILL } from '@/lib/difficulty';
import { type Answer, LETTERS, type Status, statusOf } from '@/lib/quiz';
import type { Mcq } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { InlineCode } from '@/components/common/inline-code';
import { panel } from './quiz-styles';

type QuizPlayProps = {
  questions: Mcq[];
  answers: Record<number, Answer>;
  index: number;
  subjectName: (id: string) => string;
  timer: boolean;
  timeLeft: number;
  onPick: (option: number) => void;
  onSkip: () => void;
  onNext: () => void;
  onQuit: () => void;
};

const segmentClass: Record<Status, string> = {
  ok: 'bg-primary',
  bad: 'bg-bad',
  skip: 'bg-muted-foreground',
  none: 'bg-secondary',
};

export function QuizPlay({ questions, answers, index, subjectName, timer, timeLeft, onPick, onSkip, onNext, onQuit }: QuizPlayProps) {
  const mcq = questions[index];
  if (!mcq) return null;

  const total = questions.length;
  const chosen = answers[index];
  const answered = chosen !== undefined;
  const status = statusOf(mcq, chosen);
  const score = questions.filter((q, i) => statusOf(q, answers[i]) === 'ok').length;
  const correctLetter = LETTERS[mcq.answer];

  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-5 px-4 pt-8 pb-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" className="h-10" onClick={onQuit}>
            Quit
          </Button>
          <span className="font-mono text-sm text-muted-foreground">
            Question {index + 1} of {total}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[13.5px] text-muted-foreground">
            Score{' '}
            <strong className="text-foreground">
              {score}/{total}
            </strong>
          </span>
          {timer ? (
            <span
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-[10px] px-3 font-mono text-sm font-medium',
                timeLeft <= 10 ? 'bg-bad-soft text-bad-text' : 'border border-border bg-card'
              )}
              aria-live={timeLeft <= 10 ? 'polite' : 'off'}
            >
              <Timer className="size-4" aria-hidden="true" />
              0:{String(timeLeft).padStart(2, '0')}
              <span className="sr-only">seconds left</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex gap-1" aria-hidden="true">
        {questions.map((q, i) => (
          <span
            key={q.id}
            className={cn('h-1.5 flex-1 rounded-full', i === index ? 'bg-foreground' : segmentClass[statusOf(q, answers[i])])}
          />
        ))}
      </div>

      <section className={cn(panel, 'flex flex-col gap-5 p-6 sm:p-7')}>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-secondary px-2.5 py-[3px] text-xs font-semibold">{subjectName(mcq.subject)}</span>
          <span className={cn('rounded-full px-2.5 py-[3px] text-xs font-semibold', DIFFICULTY_PILL[mcq.difficulty])}>
            {DIFFICULTY_LABEL[mcq.difficulty]}
          </span>
        </div>
        <h1 className="font-display text-[22px] leading-[1.3] font-semibold sm:text-[26px]">
          <InlineCode text={mcq.q} />
        </h1>
        {mcq.code ? (
          <pre className="scrollbar-thin overflow-x-auto rounded-xl border border-border bg-code px-[18px] py-4 font-mono text-sm leading-[1.65] text-code-foreground">
            {mcq.code}
          </pre>
        ) : null}
        <div className="flex flex-col gap-2.5" role="group" aria-label="Answer options">
          {mcq.options.map((text, i) => {
            const isRight = answered && i === mcq.answer;
            const isWrong = answered && i === chosen && i !== mcq.answer;
            return (
              <button
                key={text}
                type="button"
                onClick={() => onPick(i)}
                aria-pressed={chosen === i}
                disabled={answered}
                className={cn(
                  'flex min-h-14 w-full items-center gap-3.5 rounded-[14px] border-[1.5px] px-4 py-3 text-left transition-colors disabled:cursor-default',
                  isRight && 'border-primary bg-accent-soft text-accent-text',
                  isWrong && 'border-bad bg-bad-soft text-bad-text',
                  !isRight && !isWrong && 'border-border bg-card',
                  !answered && 'hover:border-muted-foreground',
                  answered && !isRight && !isWrong && 'text-muted-foreground'
                )}
              >
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-[13px] font-medium',
                    isRight ? 'bg-primary text-primary-foreground' : isWrong ? 'bg-bad text-background' : 'bg-secondary'
                  )}
                >
                  {LETTERS[i]}
                </span>
                <span className="min-w-0 flex-1 text-[15.5px]">
                  <InlineCode text={text} />
                </span>
                {isRight ? <Check className="size-5" strokeWidth={2.5} aria-label="Correct answer" /> : null}
                {isWrong ? <X className="size-5" strokeWidth={2.5} aria-label="Your answer, incorrect" /> : null}
              </button>
            );
          })}
        </div>

        {answered ? (
          <div
            className={cn(
              'rounded-[14px] border px-[18px] py-4',
              status === 'ok' ? 'border-primary bg-accent-soft text-accent-text' : 'border-bad bg-bad-soft text-bad-text'
            )}
            aria-live="polite"
          >
            <div className="text-[15px] font-semibold">
              {status === 'ok'
                ? 'Correct!'
                : status === 'skip'
                  ? `Skipped — the answer is ${correctLetter}`
                  : `Not quite — the answer is ${correctLetter}`}
            </div>
            <p className="mt-1 text-[14.5px] leading-[1.65] text-foreground-2">
              <InlineCode text={mcq.explanation} />
            </p>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="outline" size="lg" className="font-medium" onClick={onSkip} disabled={answered}>
          Skip
        </Button>
        <Button size="lg" onClick={onNext} disabled={!answered}>
          {index < total - 1 ? 'Next question' : 'See results'}
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      <p className="hidden text-center text-[12.5px] text-muted-foreground sm:block">
        Keys: <kbd className="font-mono">1–4</kbd> or <kbd className="font-mono">A–D</kbd> to answer ·{' '}
        <kbd className="font-mono">Enter</kbd> for next
      </p>
    </div>
  );
}
