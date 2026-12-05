---
id: react-cancel-api-requests
title: A user leaves a page while its data is still loading. How do you cancel that request, and why bother?
alsoAsked: How do you cancel ongoing API requests in React?
followUps:
  - q: Why does the first request show as cancelled in the Network tab during development?
    a: >-
      Strict Mode mounts, cleans up and mounts again, so the cleanup aborts the first request and a second one is sent.
      That is expected and proves the cleanup works. In production only one request goes out.
  - q: Does aborting stop the server from processing the request?
    a: >-
      No. `abort()` only stops the browser waiting for and reading the response. The request may already have reached
      the server, which can finish the work, so do not rely on aborting for correctness on mutations like payments; make
      those idempotent instead.
  - q: How do you add a timeout, or cancel an Axios request?
    a: >-
      `AbortSignal.timeout(ms)` gives a signal that aborts after the delay, and `AbortSignal.any([...])` combines it
      with a user-cancel signal. A timeout rejects with a `TimeoutError`, not an `AbortError`, so check for both. Axios
      accepts the same `signal` option, and its old `CancelToken` is deprecated.
difficulty: medium
tags: [async, data-fetching, hooks, senior]
order: 12
answer: >-
  I cancel ongoing requests using `AbortController`. In React, I usually create the controller inside `useEffect` and
  abort it in the cleanup function to prevent stale updates and memory leaks.
---

### Use `AbortController`

```tsx
React.useEffect(() => {
  const controller = new AbortController();

  async function loadData(): Promise<void> {
    try {
      const response = await fetch("/api/users", {
        signal: controller.signal,
      });

      const data = await response.json();
      console.log(data);
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        console.error(error);
      }
    }
  }

  loadData();

  return () => {
    controller.abort();
  };
}, []);
```
