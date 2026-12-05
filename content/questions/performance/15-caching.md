---
id: performance-caching
title: Product categories barely change but are fetched on every visit. Where in the stack could you cache them?
alsoAsked: What is caching?
followUps:
  - q: Why can hashed assets use `max-age=31536000, immutable` but HTML can't?
    a: >-
      A hashed name like `main.abc123.js` changes whenever the content changes, so an old URL never needs updating and
      can be cached for a year. HTML keeps the same URL and points at the latest hashes, so it needs `no-cache`
      (revalidate on every use) or a short max-age; otherwise users keep an old page that references assets from an old
      build.
  - q: What does `stale-while-revalidate` do?
    a: >-
      It lets a cache serve a stale response immediately for a set window after it expires, while it fetches a fresh
      copy in the background for next time. For example `Cache-Control: max-age=60, stale-while-revalidate=300` keeps
      responses fast with data at most a few minutes old. Data libraries like SWR and TanStack Query apply the same idea
      in memory.
  - q: What is wrong with the simple `Map` cache shown here?
    a: >-
      It never expires or invalidates, so users see stale data until they reload, and it grows without limit. Two calls
      for the same id before the first one finishes both hit the network; caching the promise instead of the result
      fixes that. Real apps add a TTL, a size limit and invalidation after mutations, which is what query libraries
      provide.
difficulty: easy
tags: [caching, performance]
order: 15
answer: >-
  Caching stores data or assets so they can be reused quickly. In frontend apps, caching can happen in the browser,
  CDN, service worker, memory, or API libraries. It improves performance and reduces server load.
---

### Definition

Caching means storing data temporarily so future requests can be served faster without recomputing or refetching everything.

### Real-life scenario

If product categories rarely change, the browser or CDN can cache them instead of fetching from the server every time.

### Types of caching

- Browser cache
- HTTP cache
- CDN cache
- Service worker cache
- In-memory cache
- API client cache
- LocalStorage/sessionStorage cache

### HTTP cache example

```text
Cache-Control: public, max-age=31536000, immutable
```

Good for versioned static assets like:

- `main.abc123.js`
- `logo.abc123.webp`

### Simple frontend memory cache

```ts
type User = {
  id: number;
  name: string;
};

const userCache = new Map<number, User>();

async function getUser(id: number): Promise<User> {
  if (userCache.has(id)) {
    return userCache.get(id)!;
  }

  const response = await fetch(`/api/users/${id}`);
  const user: User = await response.json();

  userCache.set(id, user);

  return user;
}
```
