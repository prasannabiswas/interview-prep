---
id: testing-hooks
title: How would you test a custom `useCounter` hook without building a component just for the test?
alsoAsked: How do you test hooks?
followUps:
  - q: When would you test a hook through a component instead of with `renderHook`?
    a: >-
      When the hook belongs to one component, test that component, because that is the behaviour users see and the test
      survives refactoring the hook away. `renderHook` pays off for shared hooks with their own contract, like
      `useDebounce` or `usePagination`, used across many components.
  - q: How do you test a hook that fetches data?
    a: >-
      Pass `renderHook` a `wrapper` with the providers it needs, such as a fresh `QueryClientProvider` with retries
      turned off, mock the endpoint with MSW, then wait with `await waitFor(() =>
      expect(result.current.isSuccess).toBe(true))`. Turning retries off stops error tests from sitting through the
      default retry delays.
  - q: Why does React warn about an update not wrapped in `act` even though you used `renderHook`?
    a: >-
      The hook updated state after the test's synchronous code finished, for example when a promise resolved or a timer
      fired. Wait for that update with `await waitFor(...)` or a `findBy` query, which handle `act` for you, or wrap the
      triggering call in `await act(async () => ...)`. The warning usually means the test ended before the hook settled.
difficulty: medium
tags: [testing, hooks]
order: 8
answer: >-
  I test custom hooks using `renderHook`. When the hook updates state, I wrap actions inside `act`. If the hook depends
  on context, I provide a wrapper provider.
note: >-
  `renderHook` comes from `@testing-library/react`, which replaces the deprecated `@testing-library/react-hooks`
  package, and `act` is now imported from `react` (React 18.3+ moved it out of `react-dom/test-utils`).
---

### Definition

Hooks are tested by rendering them inside a test environment and checking their state or returned functions.

### Real-life scenario

A custom `useCounter` hook should increase, decrease, and reset count correctly.

### Hook example

```ts
import { useState } from "react";

function useCounter(initialValue: number = 0) {
  const [count, setCount] = useState<number>(initialValue);

  function increment(): void {
    setCount((prev) => prev + 1);
  }

  function decrement(): void {
    setCount((prev) => prev - 1);
  }

  return {
    count,
    increment,
    decrement,
  };
}
```

### Test example

```ts
import { act } from "react";
import { renderHook } from "@testing-library/react";

test("increments counter", () => {
  const { result } = renderHook(() => useCounter(0));

  act(() => {
    result.current.increment();
  });

  expect(result.current.count).toBe(1);
});
```
