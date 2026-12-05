import type { Metadata } from 'next';
import { getQuestionIndex } from '@/lib/content';
import { SavedList } from '@/components/reader/saved-list';

export const metadata: Metadata = {
  title: 'Saved for revision',
};

export default function SavedPage() {
  return <SavedList index={getQuestionIndex()} />;
}
