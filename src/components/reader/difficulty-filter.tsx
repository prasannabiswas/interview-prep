import { DIFFICULTY_LABEL } from '@/lib/difficulty';
import { DIFFICULTIES, type Difficulty } from '@/lib/types';
import { cn } from '@/lib/utils';

export type Level = 'all' | Difficulty;

const pillClass = (on: boolean) =>
  cn(
    'h-11 rounded-full border px-4 text-sm font-medium transition-colors',
    on ? 'border-foreground bg-foreground text-background' : 'border-border bg-transparent text-foreground hover:bg-accent'
  );

export function DifficultyFilter({ value, onChange }: { value: Level; onChange: (level: Level) => void }) {
  const levels: Level[] = ['all', ...DIFFICULTIES];
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by difficulty">
      {levels.map((level) => (
        <button
          key={level}
          type="button"
          aria-pressed={value === level}
          onClick={() => onChange(level)}
          className={pillClass(value === level)}
        >
          {level === 'all' ? 'All' : DIFFICULTY_LABEL[level]}
        </button>
      ))}
    </div>
  );
}
