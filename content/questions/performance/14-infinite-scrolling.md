---
id: performance-infinite-scrolling
title: Build an infinite-scroll feed that stays smooth after 5,000 items. How would you load and render it?
alsoAsked: How do you implement infinite scrolling efficiently?
followUps:
  - q: Why use cursor-based pagination instead of page numbers?
    a: >-
      With offsets or page numbers, items added at the top shift every page, so users see duplicates or miss items, and
      large offsets get slow in the database. A cursor, such as the last item's id or timestamp, asks for items after
      that point, which stays stable while the feed changes.
  - q: The sentinel triggers `loadMore` twice, or stops loading when the first page is too short to fill the screen. Why?
    a: >-
      Double calls happen when the observer fires again, or is recreated, while the first request is still pending, so
      guard with an in-flight flag and a `hasMore` flag. The observer only fires when visibility changes, so if the
      sentinel never leaves the viewport it never fires again; after each load, check whether it is still visible and
      fetch the next page. A `rootMargin` of a few hundred pixels starts loading before the user reaches the end.
  - q: How does virtualization change memory use compared with plain infinite scroll?
    a: >-
      Plain infinite scroll keeps every loaded item in the DOM, so after thousands of rows, memory, style and layout
      costs grow and scrolling starts to jank. Virtualization, with libraries like react-window or TanStack Virtual,
      renders only the visible rows plus a small buffer. The trade-offs are that find-in-page cannot see off-screen rows
      and variable row heights must be measured.
difficulty: hard
tags: [performance, implementation, senior]
order: 14
answer: >-
  I implement infinite scrolling using IntersectionObserver, cursor-based pagination, duplicate request prevention,
  loading states, and virtualization for very large lists.
note: >-
  The doc's effect had an empty dependency array, so the observer kept calling the first render's `loadMore` (a stale
  closure). It now depends on `loadMore`, which should be wrapped in `useCallback`.
---

### Best approach

Use `IntersectionObserver` on a sentinel element after the last item.

```tsx
const observerRef = React.useRef<HTMLDivElement | null>(null);

React.useEffect(() => {
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      loadMore();
    }
  });

  if (observerRef.current) {
    observer.observe(observerRef.current);
  }

  return () => observer.disconnect();
}, [loadMore]);
```

### Important optimizations

- Use pagination cursor
- Prevent duplicate requests
- Show loader
- Handle end state
- Virtualize long lists
- Cancel stale requests
