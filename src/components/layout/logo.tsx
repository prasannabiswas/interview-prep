import Link from 'next/link';

export function LogoMark() {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V14" />
        <path d="M12 17.5v.01" />
        <rect x="3" y="3" width="18" height="18" rx="5" />
      </svg>
    </span>
  );
}

export function Logo({ tagline = true }: { tagline?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-3 rounded-xl">
      <LogoMark />
      <span className="min-w-0">
        <span className="block font-display text-[19px] leading-tight font-bold tracking-[-0.01em]">PrepDeck</span>
        {tagline ? (
          <span className="hidden truncate text-[12.5px] text-muted-foreground sm:block">Interview questions, subject by subject</span>
        ) : null}
      </span>
    </Link>
  );
}
