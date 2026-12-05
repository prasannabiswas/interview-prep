'use client';

import { useEffect, useState } from 'react';
import { addQuizResult } from '@/lib/progress-store';
import { type Answer, type DiffChoice, SECONDS_PER_QUESTION, availableCount, buildQuiz, shuffle, statusOf } from '@/lib/quiz';
import type { Mcq } from '@/lib/types';
import { useHotkey } from '@/hooks/use-hotkey';
import { QuizPlay } from './quiz-play';
import { QuizResults } from './quiz-results';
import { QuizSetup, type QuizSubject } from './quiz-setup';

type Screen = 'setup' | 'quiz' | 'results';

const OPTION_KEYS = ['1', '2', '3', '4', 'a', 'b', 'c', 'd', 'A', 'B', 'C', 'D', 'Enter'];

export function QuizApp({ subjects, mcqs }: { subjects: QuizSubject[]; mcqs: Mcq[] }) {
  const [screen, setScreen] = useState<Screen>('setup');
  const [selected, setSelected] = useState<string[]>(() => subjects.slice(0, 3).map((s) => s.id));
  const [count, setCount] = useState(10);
  const [diff, setDiff] = useState<DiffChoice>('mixed');
  const [timer, setTimer] = useState(true);
  const [questions, setQuestions] = useState<Mcq[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);

  const answered = answers[index] !== undefined;
  const timeLeft = Math.max(0, Math.ceil((deadline - now) / 1000));
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const subjectName = (id: string) => names.get(id) ?? id;

  useEffect(() => {
    if (screen !== 'quiz' || !timer || answered) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= deadline) setAnswers((prev) => (prev[index] === undefined ? { ...prev, [index]: 'skip' } : prev));
    }, 250);
    return () => window.clearInterval(id);
  }, [screen, timer, answered, deadline, index]);

  const startClock = () => {
    const t = Date.now();
    setNow(t);
    setDeadline(t + SECONDS_PER_QUESTION * 1000);
  };

  const run = (list: Mcq[]) => {
    if (!list.length) return;
    setQuestions(list);
    setIndex(0);
    setAnswers({});
    startClock();
    setScreen('quiz');
    window.scrollTo({ top: 0 });
  };

  const pick = (option: number) => {
    if (answered) return;
    setAnswers((prev) => ({ ...prev, [index]: option }));
  };

  const finish = () => {
    const correct = questions.filter((q, i) => statusOf(q, answers[i]) === 'ok').length;
    addQuizResult({ at: Date.now(), total: questions.length, correct, subjects: [...new Set(questions.map((q) => q.subject))] });
    setScreen('results');
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (!answered) return;
    if (index < questions.length - 1) {
      setIndex(index + 1);
      startClock();
    } else {
      finish();
    }
  };

  useHotkey(
    OPTION_KEYS,
    (event) => {
      if (event.key === 'Enter') {
        if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
        next();
        return;
      }
      const option = '1234'.includes(event.key) ? Number(event.key) - 1 : 'abcd'.indexOf(event.key.toLowerCase());
      if (option >= 0) pick(option);
    },
    screen === 'quiz'
  );

  if (screen === 'quiz') {
    return (
      <QuizPlay
        questions={questions}
        answers={answers}
        index={index}
        subjectName={subjectName}
        timer={timer}
        timeLeft={timeLeft}
        onPick={pick}
        onSkip={() => !answered && setAnswers((prev) => ({ ...prev, [index]: 'skip' }))}
        onNext={next}
        onQuit={() => setScreen('setup')}
      />
    );
  }

  if (screen === 'results') {
    return (
      <QuizResults
        questions={questions}
        answers={answers}
        subjectName={subjectName}
        timer={timer}
        onRetry={() => run(shuffle(questions.filter((q, i) => statusOf(q, answers[i]) !== 'ok')))}
        onNew={() => setScreen('setup')}
      />
    );
  }

  return (
    <QuizSetup
      subjects={subjects}
      selected={selected}
      onToggleSubject={(id) => setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))}
      onSelectAll={() => setSelected(subjects.map((s) => s.id))}
      onClear={() => setSelected([])}
      count={count}
      onCount={setCount}
      diff={diff}
      onDiff={setDiff}
      timer={timer}
      onTimer={setTimer}
      available={availableCount(mcqs, selected, diff)}
      onStart={() => run(buildQuiz(mcqs, selected, diff, count))}
    />
  );
}
