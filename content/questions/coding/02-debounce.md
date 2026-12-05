---
id: coding-debounce
title: Implement `debounce(fn, delay)` so a search box only calls the API after the user has stopped typing for `delay` ms.
alsoAsked: Implement a debounce function
followUps:
  - q: How would you add a `cancel()` method, for example to stop a pending call when a component unmounts?
    a: >-
      Keep `timer` in the closure and attach a `cancel` property to the returned function that calls
      `clearTimeout(timer)`. In React, call `debounced.cancel()` in the `useEffect` cleanup so a pending search does
      not fire after the component has unmounted.
  - q: What changes for a leading-edge debounce?
    a: >-
      A leading debounce runs `fn` immediately on the first call, then ignores calls until `delay` ms pass with no new
      call. Call `fn` only when no timer is active, and on every call reset a timer whose callback just sets `timer`
      back to `undefined`. It suits a submit button, where the first click should act at once and rapid repeat clicks
      should be ignored.
  - q: How would you unit test it?
    a: >-
      Use fake timers so the test does not wait in real time: with Jest, call `jest.useFakeTimers()`, call the
      debounced function several times, then, for a 500 ms delay, `jest.advanceTimersByTime(499)` and assert the spy
      has not been called. Advance 1 ms more and assert it was called once, with the arguments from the last call.
difficulty: medium
tags: [implementation, functions, async, typescript]
order: 2
answer: >-
  Debounce runs a function only after the user stops triggering it. Every call clears the previous timer and starts a
  new `setTimeout`, so only the final call runs, `delay` ms after the last trigger. Each call is O(1) time, and the
  closure keeps O(1) extra space (one timer id).
---

### Definition

Debounce is used when you want to run a function **only after the user stops triggering it**.

Best example: search input.

### Implementation

```ts
function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timer);

    timer = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}
```

### Usage

```ts
const searchProducts = debounce((query: string) => {
  console.log(`API call for: ${query}`);
}, 500);

searchProducts("m");
searchProducts("mo");
searchProducts("mob");
searchProducts("mobile");
```

Only the final call runs.

### Another example

```ts
function searchApi(query: string): void {
  console.log("Searching for:", query);
}

const debouncedSearch = debounce(searchApi, 500);

debouncedSearch("r");
debouncedSearch("re");
debouncedSearch("rea");
debouncedSearch("react");
```

Only the final call runs after 500ms.

### Real-life scenario

Search input API calls should happen only after the user stops typing.
