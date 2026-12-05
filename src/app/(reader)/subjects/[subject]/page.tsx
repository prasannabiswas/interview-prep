import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getCheatSheet, getQuestions, getSubject, getSubjects, getTagLabels } from '@/lib/content';
import { CheatSheet } from '@/components/reader/cheat-sheet';
import { ReaderView } from '@/components/reader/reader-view';
import { toReaderItems } from '@/components/reader/to-reader-items';

export const dynamicParams = false;

export function generateStaticParams() {
  return getSubjects().map((subject) => ({ subject: subject.id }));
}

export async function generateMetadata({ params }: PageProps<'/subjects/[subject]'>): Promise<Metadata> {
  const { subject: id } = await params;
  const subject = getSubject(id);
  return subject ? { title: `${subject.name} questions`, description: subject.blurb } : {};
}

export default async function SubjectPage({ params }: PageProps<'/subjects/[subject]'>) {
  const { subject: id } = await params;
  const subject = getSubject(id);
  if (!subject) notFound();

  const subjects = getSubjects();
  const index = subjects.findIndex((s) => s.id === id);
  const prev = subjects[index - 1];
  const next = subjects[index + 1];
  const cheatSheet = getCheatSheet(id);
  const items = toReaderItems(getQuestions(id), getTagLabels(), { [subject.id]: subject.name });

  return (
    <ReaderView
      title={subject.name}
      blurb={subject.blurb}
      items={items}
      trackSubject={subject.id}
      extra={subject.extra}
      cheatSheet={cheatSheet ? <CheatSheet source={cheatSheet} /> : null}
      footer={
        <nav aria-label="Other subjects" className="grid gap-3 pt-2 sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/subjects/${prev.id}/`}
              className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3 hover:border-primary"
            >
              <ArrowLeft className="size-5 text-muted-foreground" aria-hidden="true" />
              <span>
                <span className="block text-[12.5px] text-muted-foreground">Previous subject</span>
                <span className="font-display font-semibold">{prev.name}</span>
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next ? (
            <Link
              href={`/subjects/${next.id}/`}
              className="flex min-h-16 items-center justify-end gap-3 rounded-2xl border border-border bg-card px-5 py-3 text-right hover:border-primary"
            >
              <span>
                <span className="block text-[12.5px] text-muted-foreground">Next subject</span>
                <span className="font-display font-semibold">{next.name}</span>
              </span>
              <ArrowRight className="size-5 text-muted-foreground" aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      }
    />
  );
}
