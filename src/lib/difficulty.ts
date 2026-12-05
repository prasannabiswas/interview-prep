import type { Difficulty } from './types';

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const DIFFICULTY_PILL: Record<Difficulty, string> = {
  easy: 'bg-easy-soft text-easy',
  medium: 'bg-medium-soft text-medium',
  hard: 'bg-hard-soft text-hard',
};
