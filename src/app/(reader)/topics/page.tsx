import type { Metadata } from 'next';
import { getTags } from '@/lib/content';
import { TopicGrid } from '@/components/reader/topic-grid';

export const metadata: Metadata = {
  title: 'Topics',
  description: 'Interview questions grouped by topic across every subject.',
};

export default function TopicsPage() {
  const tags = getTags().sort((a, b) => b.count - a.count);

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-[20px] border border-border bg-card p-6 sm:p-7">
        <p className="font-mono text-[12.5px] text-accent-text">{tags.length} topics</p>
        <h1 className="mt-1.5 mb-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[40px]">
          Browse by topic
        </h1>
        <p className="max-w-[600px] text-muted-foreground">
          A topic gathers every answer about one idea, whichever subject it sits in. Pick async to see the event loop, promises and race
          conditions together.
        </p>
      </section>
      <TopicGrid tags={tags} />
    </div>
  );
}
