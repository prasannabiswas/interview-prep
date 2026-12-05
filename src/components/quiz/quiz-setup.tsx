'use client';

import { ArrowRight, Check } from 'lucide-react';
import { DIFFICULTY_LABEL } from '@/lib/difficulty';
import { COUNT_OPTIONS, DIFF_OPTIONS, type DiffChoice, SECONDS_PER_QUESTION } from '@/lib/quiz';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { panel, pill } from './quiz-styles';

export type QuizSubject = { id: string; name: string; abbr: string; mcqCount: number };

type QuizSetupProps = {
  subjects: QuizSubject[];
  selected: string[];
  onToggleSubject: (id: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  count: number;
  onCount: (count: number) => void;
  diff: DiffChoice;
  onDiff: (diff: DiffChoice) => void;
  timer: boolean;
  onTimer: (on: boolean) => void;
  available: number;
  onStart: () => void;
};

export function QuizSetup(props: QuizSetupProps) {
  const { subjects, selected, count, diff, timer, available } = props;
  const chosen = subjects.filter((s) => selected.includes(s.id));
  const planned = Math.min(count, available);
  const firstChosen = chosen[0];
  const modeLabel =
    chosen.length === 0
      ? 'Select at least one subject'
      : chosen.length === 1 && firstChosen
        ? `Single subject · focused drill on ${firstChosen.name}`
        : `Mixed round · ${chosen.length} subjects`;

  return (
    <div className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-6 px-4 pt-8 pb-12 sm:px-6">
      <main className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
        <div>
          <p className="font-mono text-[12.5px] text-accent-text">Quick MCQ</p>
          <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">
            Build a quick quiz
          </h1>
          <p className="max-w-[620px] text-muted-foreground">
            Pick one subject for a focused drill, or several for a mixed round. Questions from each subject you pick are mixed together.
          </p>
        </div>

        <section className={cn(panel, 'flex flex-col gap-4 p-6')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold">1. Subjects</h2>
              <p className="text-[13.5px] text-muted-foreground">{modeLabel}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-10" onClick={props.onSelectAll}>
                Select all
              </Button>
              <Button variant="outline" size="sm" className="h-10" onClick={props.onClear}>
                Clear
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {subjects.map((subject) => {
              const on = selected.includes(subject.id);
              return (
                <button
                  key={subject.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => props.onToggleSubject(subject.id)}
                  className={cn(
                    'flex min-h-16 items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-colors',
                    on ? 'border-primary bg-accent-soft' : 'border-transparent bg-secondary hover:border-border'
                  )}
                >
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-[9px] font-mono text-[12.5px] font-medium',
                      on ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground'
                    )}
                  >
                    {subject.abbr}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{subject.name}</span>
                    <span className="block text-[12.5px] text-muted-foreground">{subject.mcqCount} MCQs</span>
                  </span>
                  <span
                    className={cn(
                      'flex size-[22px] shrink-0 items-center justify-center rounded-md',
                      on ? 'bg-primary text-primary-foreground' : 'border-[1.5px] border-muted-foreground'
                    )}
                  >
                    {on ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className={cn(panel, 'flex flex-col gap-[22px] p-6')}>
          <h2 className="font-display text-xl font-semibold">2. Settings</h2>
          <div className="flex flex-col gap-2.5">
            <div className="text-[13.5px] font-semibold text-muted-foreground">Number of questions</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Number of questions">
              {COUNT_OPTIONS.map((n) => (
                <button key={n} type="button" aria-pressed={count === n} onClick={() => props.onCount(n)} className={pill(count === n)}>
                  {n} questions
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="text-[13.5px] font-semibold text-muted-foreground">Difficulty</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Difficulty">
              {DIFF_OPTIONS.map((d) => (
                <button key={d} type="button" aria-pressed={diff === d} onClick={() => props.onDiff(d)} className={pill(diff === d)}>
                  {d === 'mixed' ? 'Mixed' : DIFFICULTY_LABEL[d]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-[18px]">
            <div>
              <div id="timer-label" className="font-semibold">
                Timer
              </div>
              <div className="text-[13.5px] text-muted-foreground">
                {SECONDS_PER_QUESTION} seconds per question; when time runs out the question counts as skipped
              </div>
            </div>
            <Switch checked={timer} onCheckedChange={props.onTimer} aria-labelledby="timer-label" />
          </div>
        </section>
      </main>

      <aside
        className={cn(panel, 'flex max-w-full min-w-0 flex-[1_1_300px] flex-col gap-[18px] p-6 lg:sticky lg:top-[104px] lg:max-w-[380px]')}
      >
        <h2 className="font-display text-xl font-semibold">Your quiz</h2>
        <div className="flex flex-wrap gap-1.5">
          {chosen.length ? (
            chosen.map((s) => (
              <span key={s.id} className="rounded-full bg-secondary px-2.5 py-1 text-[13px] font-medium">
                {s.name}
              </span>
            ))
          ) : (
            <span className="text-[13.5px] text-muted-foreground">No subjects selected yet</span>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-secondary p-3.5">
            <dt className="text-[12.5px] text-muted-foreground">Questions</dt>
            <dd className="mt-0.5 font-display text-[26px] font-bold">{planned}</dd>
          </div>
          <div className="rounded-xl bg-secondary p-3.5">
            <dt className="text-[12.5px] text-muted-foreground">Time</dt>
            <dd className="mt-0.5 font-display text-[26px] font-bold">
              {timer ? `${Math.ceil((planned * SECONDS_PER_QUESTION) / 60)} min` : 'Untimed'}
            </dd>
          </div>
        </dl>
        {chosen.length > 0 && available < count ? (
          <p className="text-[13px] text-muted-foreground">Only {available} questions match these settings, so the quiz will be shorter.</p>
        ) : null}
        <Button size="lg" onClick={props.onStart} disabled={planned === 0}>
          Start quiz
          <ArrowRight aria-hidden="true" />
        </Button>
      </aside>
    </div>
  );
}
