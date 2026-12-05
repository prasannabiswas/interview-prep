'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';

type SearchContextValue = { query: string; setQuery: (query: string) => void };

const SearchContext = createContext<SearchContextValue>({ query: '', setQuery: () => {} });

/** The query belongs to the page it was typed on, so it resets when the route changes. */
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [entry, setEntry] = useState({ path: pathname, query: '' });
  const query = entry.path === pathname ? entry.query : '';
  const setQuery = useCallback((next: string) => setEntry({ path: pathname, query: next }), [pathname]);
  const value = useMemo(() => ({ query, setQuery }), [query, setQuery]);

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearch() {
  return useContext(SearchContext);
}
