import { getSubjects } from '@/lib/content';
import { MobileNav } from '@/components/layout/mobile-nav';
import { SearchInput } from '@/components/layout/search-input';
import { SearchProvider } from '@/components/layout/search-provider';
import { SiteHeader } from '@/components/layout/site-header';
import { SubjectNav } from '@/components/layout/subject-nav';

export default function ReaderLayout({ children }: LayoutProps<'/'>) {
  const subjects = getSubjects().map(({ id, name, abbr, total, questionIds }) => ({ id, name, abbr, total, questionIds }));
  const subjectNames = Object.fromEntries(subjects.map((s) => [s.id, s.name]));
  const defaultSubject = subjects[0]?.id ?? 'javascript';

  return (
    <SearchProvider>
      <SiteHeader
        defaultSubject={defaultSubject}
        search={<SearchInput subjectNames={subjectNames} />}
        mobileNav={
          <MobileNav>
            <SubjectNav subjects={subjects} />
          </MobileNav>
        }
      />
      <div className="mx-auto flex max-w-[1360px] items-start gap-6 px-4 py-6 sm:px-6">
        <aside className="sticky top-[93px] hidden max-h-[calc(100dvh-109px)] w-[280px] shrink-0 scrollbar-thin overflow-y-auto pb-2 lg:block">
          <SubjectNav subjects={subjects} />
        </aside>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </SearchProvider>
  );
}
