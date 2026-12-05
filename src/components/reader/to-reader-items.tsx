import type { Question } from '@/lib/types';
import { Markdown } from '@/components/common/markdown';
import type { ReaderItem } from './question-card';

/** Server-side: renders each question's Markdown once so the client list ships no Markdown or shiki code. */
export function toReaderItems(
  questions: Question[],
  tagLabels: Record<string, string>,
  subjectNames: Record<string, string>
): ReaderItem[] {
  return questions.map((q, index) => ({
    id: q.id,
    num: index + 1,
    title: q.title,
    difficulty: q.difficulty,
    tags: q.tags.map((id) => ({ id, label: tagLabels[id] ?? id })),
    note: q.note,
    alsoAsked: q.alsoAsked,
    subject: q.subject,
    subjectName: subjectNames[q.subject] ?? q.subject,
    searchText: q.searchText,
    answer: <Markdown source={q.answer} />,
    body: q.body ? <Markdown source={q.body} /> : null,
    followUps: q.followUps.map((f) => ({ q: f.q, a: <Markdown source={f.a} /> })),
  }));
}
