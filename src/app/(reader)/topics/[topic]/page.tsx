import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getQuestionsByTag, getSubjects, getTagLabels, getTags } from '@/lib/content';
import { ReaderView } from '@/components/reader/reader-view';
import { toReaderItems } from '@/components/reader/to-reader-items';

export const dynamicParams = false;

export function generateStaticParams() {
  return getTags().map((tag) => ({ topic: tag.id }));
}

export async function generateMetadata({ params }: PageProps<'/topics/[topic]'>): Promise<Metadata> {
  const { topic } = await params;
  const label = getTagLabels()[topic];
  return label
    ? { title: `${label} questions`, description: `Interview questions about ${label.toLowerCase()} across every subject.` }
    : {};
}

export default async function TopicPage({ params }: PageProps<'/topics/[topic]'>) {
  const { topic } = await params;
  const tag = getTags().find((t) => t.id === topic);
  if (!tag) notFound();

  const subjectNames = Object.fromEntries(getSubjects().map((s) => [s.id, s.name]));
  const items = toReaderItems(getQuestionsByTag(topic), getTagLabels(), subjectNames);
  const subjectCount = tag.bySubject.length;

  return (
    <ReaderView
      title={tag.label}
      blurb={`Every question tagged #${tag.id}, from ${subjectCount} ${subjectCount === 1 ? 'subject' : 'subjects'}.`}
      items={items}
      groupBySubject
    />
  );
}
