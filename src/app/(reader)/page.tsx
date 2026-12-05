import { getMcqs, getQuestionIndex, getSubjects, getTags } from '@/lib/content';
import { OverviewDashboard } from '@/components/reader/overview-dashboard';

export default function OverviewPage() {
  const subjects = getSubjects();
  const tags = getTags().sort((a, b) => b.count - a.count);

  return <OverviewDashboard subjects={subjects} tags={tags} index={getQuestionIndex()} mcqCount={getMcqs().length} />;
}
