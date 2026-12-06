import type { Metadata } from 'next';
import { getSubjects } from '@/lib/content';
import { SiteHeader } from '@/components/layout/site-header';
import { RoutineBoard } from '@/components/routine/routine-board';

export const metadata: Metadata = {
  title: 'Routine',
  description: 'Plan the next 7 days of study: drag blocks from the backlog onto a day and tick them off as you go.',
};

export default function RoutinePage() {
  const subjects = getSubjects().map(({ id, name }) => ({ id, name }));

  return (
    <>
      <SiteHeader wide defaultSubject={subjects[0]?.id ?? 'javascript'} />
      <RoutineBoard subjects={subjects} />
    </>
  );
}
