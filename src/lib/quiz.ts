import type { Difficulty, Mcq } from './types';

export type DiffChoice = 'mixed' | Difficulty;
export type Answer = number | 'skip';
export type Status = 'none' | 'ok' | 'bad' | 'skip';

export const COUNT_OPTIONS = [5, 10, 15, 20];
export const DIFF_OPTIONS: DiffChoice[] = ['mixed', 'easy', 'medium', 'hard'];
export const SECONDS_PER_QUESTION = 30;
export const LETTERS = ['A', 'B', 'C', 'D'];

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}

function inPool(mcq: Mcq, selected: string[], diff: DiffChoice) {
  return selected.includes(mcq.subject) && (diff === 'mixed' || mcq.difficulty === diff);
}

export function availableCount(mcqs: Mcq[], selected: string[], diff: DiffChoice) {
  return mcqs.filter((m) => inPool(m, selected, diff)).length;
}

/** Takes questions round-robin from each selected subject so a mixed round stays balanced, then shuffles. */
export function buildQuiz(mcqs: Mcq[], selected: string[], diff: DiffChoice, count: number) {
  const pools = selected.map((subject) => shuffle(mcqs.filter((m) => m.subject === subject && inPool(m, selected, diff))));
  const out: Mcq[] = [];
  for (let i = 0; out.length < count && pools.some((pool) => i < pool.length); i++) {
    for (const pool of pools) {
      const mcq = pool[i];
      if (mcq && out.length < count) out.push(mcq);
    }
  }
  return shuffle(out);
}

export function statusOf(mcq: Mcq, answer: Answer | undefined): Status {
  if (answer === undefined) return 'none';
  if (answer === 'skip') return 'skip';
  return answer === mcq.answer ? 'ok' : 'bad';
}
