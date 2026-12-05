'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useProgress } from '@/hooks/use-progress';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

type SiteHeaderProps = {
  search?: React.ReactNode;
  mobileNav?: React.ReactNode;
  defaultSubject: string;
};

export function SiteHeader({ search, mobileNav, defaultSubject }: SiteHeaderProps) {
  const pathname = usePathname();
  const { lastSubject } = useProgress();

  const links = [
    { href: '/', label: 'Overview', active: pathname === '/' || pathname.startsWith('/saved') },
    { href: `/subjects/${lastSubject ?? defaultSubject}/`, label: 'Q&A', active: pathname.startsWith('/subjects') },
    { href: '/topics/', label: 'Topics', active: pathname.startsWith('/topics') },
    { href: '/quiz/', label: 'Quick MCQ', active: pathname.startsWith('/quiz') },
  ];

  return (
    <header className="relative z-40 border-b border-border bg-background/85 backdrop-blur-md lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {mobileNav}
          <Logo />
        </div>
        <div className="order-last w-full lg:order-none lg:w-auto">
          <nav aria-label="Main" className="flex gap-1 rounded-xl border border-border bg-card p-1">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                aria-current={link.active ? 'page' : undefined}
                className={cn(
                  'flex h-9 flex-1 items-center justify-center rounded-lg px-3.5 text-sm whitespace-nowrap transition-colors lg:flex-none',
                  link.active ? 'bg-secondary font-semibold text-foreground' : 'font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        {search ? (
          <div className="order-last w-full md:order-none md:w-auto md:max-w-[460px] md:min-w-[280px] md:flex-1">{search}</div>
        ) : null}
        <ThemeToggle />
      </div>
    </header>
  );
}
