---
id: react-race-conditions
title: A user searches `react`, then `redux`, and the `react` results arrive last and overwrite the screen. How do you prevent that?
alsoAsked: Explain race conditions in frontend applications
followUps:
  - q: How do you handle this inside `useEffect` without `AbortController`?
    a: >-
      Use an ignore flag: declare `let ignore = false` in the effect, only set state when `!ignore`, and set `ignore =
      true` in the cleanup. When the query changes, the old effect's cleanup runs first, so its late response is
      dropped. It does not cancel the network request, so combine it with aborting where you can.
  - q: Race conditions are not only about fetching. What about a double-clicked submit button?
    a: >-
      Two clicks can send two POST requests before the first finishes and create duplicate orders. Disable the button
      while the request is pending (`useActionState` and `useFormStatus` expose a pending flag), and make the server
      idempotent with an idempotency key so a retry cannot charge twice.
  - q: How do libraries like TanStack Query deal with this for you?
    a: >-
      Each query is cached under its key, such as `['search', q]`, so a late response lands under its own key and only
      the active key's data is shown. The query function also receives an `AbortSignal`; forward it to `fetch` and
      outdated requests are cancelled.
difficulty: hard
tags: [async, data-fetching, senior]
order: 11
answer: >-
  Race conditions happen when async operations complete out of order. I prevent them by cancelling stale requests,
  tracking request IDs, disabling duplicate actions, and ensuring only the latest response updates the UI.
note: >-
  The doc's snippet aborted the request immediately after starting it. The example now shows the real pattern: abort
  the previous request in the effect cleanup when `query` changes.
---

### Definition

A race condition happens when multiple async operations finish in an unexpected order and produce incorrect UI.

### Real-life scenario

The user searches `"react"`, then quickly searches `"redux"`. If the `"react"` API response comes after `"redux"`, it
may overwrite the correct result.

### Fix

Use `AbortController` or request IDs. In React, cancel the previous request when the query changes, and ignore any response that arrives after cleanup.

```tsx
useEffect(() => {
  const controller = new AbortController();
  let ignore = false;

  fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
    .then((response) => response.json())
    .then((data) => {
      if (!ignore) setResults(data);
    })
    .catch((error) => {
      if (error.name !== "AbortError") setError(error);
    });

  return () => {
    ignore = true;
    controller.abort();
  };
}, [query]);
```

The `ignore` flag is the request-ID idea in its simplest form: only the latest effect run is allowed to update state.
