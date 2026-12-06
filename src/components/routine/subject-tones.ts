import { customSubjectName } from '@/lib/routine';

export type RoutineSubject = { id: string; name: string };
export type SubjectTone = { text: string; fill: string };
export type SubjectInfo = { name: string; tone: SubjectTone };

const SLATE: SubjectTone = { text: 'text-slate-600 dark:text-slate-400', fill: 'bg-slate-600 dark:bg-slate-400' };

/** Eight tones cycle through subjects.json order, so 16 subjects share colours; names stay on every chip. */
const TONES: SubjectTone[] = [
  { text: 'text-yellow-800 dark:text-yellow-400', fill: 'bg-yellow-700 dark:bg-yellow-400' },
  { text: 'text-cyan-700 dark:text-cyan-400', fill: 'bg-cyan-700 dark:bg-cyan-400' },
  { text: 'text-blue-700 dark:text-blue-400', fill: 'bg-blue-700 dark:bg-blue-400' },
  { text: 'text-orange-700 dark:text-orange-400', fill: 'bg-orange-700 dark:bg-orange-400' },
  { text: 'text-green-700 dark:text-green-400', fill: 'bg-green-700 dark:bg-green-400' },
  { text: 'text-purple-700 dark:text-purple-400', fill: 'bg-purple-700 dark:bg-purple-400' },
  { text: 'text-pink-700 dark:text-pink-400', fill: 'bg-pink-700 dark:bg-pink-400' },
  SLATE,
];

export function subjectLookup(subjects: RoutineSubject[]) {
  const byId = new Map(subjects.map((s, i) => [s.id, { name: s.name, tone: TONES[i % TONES.length] ?? SLATE }]));
  return (id: string): SubjectInfo => byId.get(id) ?? { name: customSubjectName(id) ?? id, tone: SLATE };
}
