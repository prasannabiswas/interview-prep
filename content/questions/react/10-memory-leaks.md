---
id: react-memory-leaks
title: Memory keeps climbing as users move around your SPA. What would you suspect in the React code, and how do you fix it?
alsoAsked: What causes memory leaks in React apps, and how do you handle them?
followUps:
  - q: How would you confirm the leak in Chrome DevTools?
    a: >-
      In the Memory panel, take a heap snapshot, repeat the navigation a few times, take another and compare them. Look
      for growing counts of detached DOM nodes or your component's objects, and use the retainers view to see which
      listener, timer or closure still holds them.
  - q: In what order do effect cleanups run?
    a: >-
      Before an effect runs again, React runs the previous cleanup with the old values, then the new effect. On unmount
      it runs every remaining cleanup. In development, Strict Mode adds an extra setup, cleanup, setup cycle on mount
      precisely to expose missing cleanups.
  - q: Can you have a cleanup function and still leak?
    a: >-
      Yes, if the cleanup does not remove the same thing that was added. `removeEventListener` needs the exact same
      function reference and `capture` option as `addEventListener`, so passing a new inline arrow function removes
      nothing. Keep the handler in a variable inside the effect and use it in both calls.
difficulty: medium
tags: [memory, hooks, performance, senior]
order: 10
answer: >-
  React memory leaks usually happen when effects are not cleaned up. I prevent them by clearing timers, removing event
  listeners, aborting API calls, unsubscribing from sockets or observables, and avoiding storing unnecessary large data
  in long-lived or global state.
note: >-
  React 18 removed the “state update on an unmounted component” warning: that update is simply ignored. Aborting the
  request is still right, because it stops the wasted network call and a stale response.
---

### Definition

A memory leak happens when memory is no longer needed but is still kept because some reference, listener, timer,
subscription, or async task is not cleaned up.

### Real-life scenario

If a component starts an interval but does not clear it when unmounted, the interval keeps running even after the
component is gone.

### Common causes

- Uncleared `setInterval` or `setTimeout`
- Event listeners not removed
- WebSocket connections or subscriptions not closed
- API response updating an unmounted component
- Large cached objects not cleared
- Large data stored in global state

### Bad example

```tsx
import { useEffect } from "react";

export default function Timer() {
  useEffect(() => {
    setInterval(() => {
      console.log("Running...");
    }, 1000);
  }, []);

  return <p>Timer</p>;
}
```

The interval is never cleared.

### Good example

```tsx
import { useEffect } from "react";

export default function Timer() {
  useEffect(() => {
    const intervalId = setInterval(() => {
      console.log("Running...");
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  return <p>Timer</p>;
}
```

### API cleanup example

```tsx
import { useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
};

export default function UserProfile() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchUser(): Promise<void> {
      try {
        const response = await fetch("/api/user", {
          signal: controller.signal,
        });

        const data: User = await response.json();
        setUser(data);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error(error.message);
        }
      }
    }

    fetchUser();

    return () => {
      controller.abort();
    };
  }, []);

  return <p>{user?.name}</p>;
}
```
