import type { Metadata } from 'next';
import { getMcqs, getSubjects } from '@/lib/content';
import { SiteHeader } from '@/components/layout/site-header';
import { QuizApp } from '@/components/quiz/quiz-app';

export const metadata: Metadata = {
  title: 'Quick MCQ',
  description: 'A timed multiple-choice quiz across the subjects you pick.',
};

export default function QuizPage() {
  const mcqs = getMcqs();
  const subjects = getSubjects()
    .map(({ id, name, abbr }) => ({ id, name, abbr, mcqCount: mcqs.filter((m) => m.subject === id).length }))
    .filter((s) => s.mcqCount > 0);

  return (
    <>
      <SiteHeader defaultSubject={subjects[0]?.id ?? 'javascript'} />
      <QuizApp subjects={subjects} mcqs={mcqs} />
    </>
  );
}
