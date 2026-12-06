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
  wide?: boolean;
};

export function SiteHeader({ search, mobileNav, defaultSubject, wide = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const { lastSubject } = useProgress();

  const links = [
    { href: '/', label: 'Overview', active: pathname === '/' || pathname.startsWith('/saved') },
    { href: `/subjects/${lastSubject ?? defaultSubject}/`, label: 'Q&A', active: pathname.startsWith('/subjects') },
    { href: '/topics/', label: 'Topics', active: pathname.startsWith('/topics') },
    { href: '/quiz/', label: 'Quick MCQ', short: 'MCQ', active: pathname.startsWith('/quiz') },
    { href: '/routine/', label: 'Routine', active: pathname.startsWith('/routine') },
  ];

  return (
    <header className="relative z-40 border-b border-border bg-background/85 backdrop-blur-md lg:sticky lg:top-0">
      <div
        className={cn(
          'mx-auto flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 sm:py-4',
          wide ? 'max-w-[1600px]' : 'max-w-[1360px]'
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {mobileNav}
          <Logo />
        </div>
        <div className="order-last w-full lg:order-none lg:w-auto">
          <nav aria-label="Main" className="flex scrollbar-thin gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                aria-current={link.active ? 'page' : undefined}
                className={cn(
                  'flex h-9 flex-1 items-center justify-center rounded-lg px-2.5 text-[13px] whitespace-nowrap transition-colors sm:px-3.5 sm:text-sm lg:flex-none',
                  link.active ? 'bg-secondary font-semibold text-foreground' : 'font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                {link.short ? (
                  <>
                    <span className="sm:hidden">{link.short}</span>
                    <span className="hidden sm:inline">{link.label}</span>
                  </>
                ) : (
                  link.label
                )}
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
