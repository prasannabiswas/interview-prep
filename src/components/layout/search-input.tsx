'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useHotkey } from '@/hooks/use-hotkey';
import { useSearch } from './search-provider';

function placeholderFor(pathname: string, subjectNames: Record<string, string>) {
  const subject = /^\/subjects\/([^/]+)/.exec(pathname)?.[1];
  if (subject) return `Search ${subjectNames[subject] ?? ''} questions`;
  if (pathname.startsWith('/topics/') && pathname.length > '/topics/'.length) return 'Search this topic';
  if (pathname.startsWith('/topics')) return 'Search topics';
  if (pathname.startsWith('/saved')) return 'Search saved questions';
  return 'Search all questions';
}

export function SearchInput({ subjectNames }: { subjectNames: Record<string, string> }) {
  const pathname = usePathname();
  const { query, setQuery } = useSearch();
  const inputRef = useRef<HTMLInputElement>(null);

  useHotkey(['/'], (event) => {
    event.preventDefault();
    inputRef.current?.focus();
  });

  return (
    <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 text-muted-foreground focus-within:border-ring">
      <Search className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="sr-only">Search questions</span>
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setQuery('');
            event.currentTarget.blur();
          }
        }}
        placeholder={placeholderFor(pathname, subjectNames)}
        className="h-10 min-w-0 flex-1 bg-transparent text-foreground outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {query ? (
        <button
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear search"
          className="-mr-1.5 flex size-8 items-center justify-center rounded-lg hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      ) : (
        <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 font-mono text-[11.5px] sm:inline">/</kbd>
      )}
    </label>
  );
}
