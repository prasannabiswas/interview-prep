---
id: performance-api-response-handling
title: Your users table flashes blank, shows stale results and fires duplicate requests. How would you clean up its API handling?
alsoAsked: How do you improve API response handling?
followUps:
  - q: Does `AbortController` stop the request on the server?
    a: >-
      No. Aborting stops the browser waiting for the response and makes the fetch reject with an `AbortError`, but a
      request that already reached the server usually keeps running there. So cancellation fixes stale UI, not server
      load, and a non-idempotent request such as a payment may still have gone through.
  - q: When would you use TanStack Query or RTK Query instead of fetching in `useEffect`?
    a: >-
      Once several screens share server data. These libraries handle caching, request deduplication, background
      refetching, stale-while-revalidate behaviour, retries and race conditions, which is a lot of easy-to-get-wrong
      code to write by hand. A plain effect is fine for a one-off request on a simple screen.
  - q: How do you avoid out-of-order search results without cancelling requests?
    a: >-
      Track the latest query and ignore any response that doesn't belong to it, for example with a request id or a local
      `ignore` flag that the effect's cleanup sets to true. Combine it with debouncing so fewer requests go out in the
      first place.
difficulty: medium
tags: [data-fetching, networking, performance]
order: 13
answer: >-
  I improve API handling by managing loading, error, success, and empty states, cancelling stale requests with
  `AbortController`, caching repeated data, using pagination, debouncing search APIs, and avoiding duplicate calls.
---

### Definition

API response handling means managing loading, success, error, empty, retry, caching, and cancellation states properly.

### Real-life scenario

A user table should not show a blank screen while loading. It should show loader, error message, retry button, and empty state.

### Practical example

```tsx
import { useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
};

type ApiState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

export default function Users() {
  const [state, setState] = useState<ApiState<User[]>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function fetchUsers(): Promise<void> {
      try {
        setState({
          data: null,
          loading: true,
          error: null,
        });

        const response = await fetch("/api/users", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch users");
        }

        const data: User[] = await response.json();

        setState({
          data,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setState({
          data: null,
          loading: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    fetchUsers();

    return () => {
      controller.abort();
    };
  }, []);

  if (state.loading) return <p>Loading users...</p>;
  if (state.error) return <p>Error: {state.error}</p>;
  if (!state.data?.length) return <p>No users found.</p>;

  return (
    <ul>
      {state.data.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

### More improvements

- Use pagination
- Use caching
- Use debounce for search APIs
- Cancel stale requests
- Use optimistic updates when suitable
- Handle empty states
- Use retry logic
- Use proper error messages
- Avoid duplicate API calls
