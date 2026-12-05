---
id: coding-throttle
title: Implement `throttle(fn, limit)` so a scroll handler runs at most once every `limit` ms, however often the event fires.
alsoAsked: Implement a throttle function
followUps:
  - q: How would you add a trailing call so the final scroll position is not lost?
    a: >-
      While calls are blocked, save the latest arguments instead of dropping them. When the timer ends, if saved
      arguments exist, call `fn` with them, clear them and start a new wait; otherwise set `canRun` back to `true`.
      This is what Lodash's `throttle` does with its default `trailing: true`.
  - q: When would you choose throttle over debounce?
    a: >-
      Throttle when you need regular updates while the event keeps firing, such as scroll position, drag tracking or
      resize-driven layout. Debounce when only the final value matters, such as a search box or auto-save after the
      user stops typing. Under continuous input a debounced function may never run, while a throttled one runs once
      per interval.
  - q: Is there a better tool than a `setTimeout` throttle for scroll-driven UI?
    a: >-
      For visual updates, throttling with `requestAnimationFrame` runs the work at most once per frame, in step with
      the browser's paint. To detect when an element enters the viewport, for lazy loading or infinite scroll,
      `IntersectionObserver` avoids a scroll listener altogether. Registering scroll listeners with `{ passive: true
      }` also keeps scrolling smooth.
difficulty: medium
tags: [implementation, functions, async, typescript]
order: 3
answer: >-
  Throttle runs a function at most once in a fixed time interval. A `canRun` flag lets the first call through and
  blocks the rest, and a `setTimeout` sets it back to `true` after `limit` ms. Each call is O(1) time and O(1) extra
  space.
note: >-
  This throttle has no trailing call: calls made during the wait are dropped, so the last event (for example the final
  scroll position) can be missed. Lodash's `throttle` has a `trailing` option (on by default) that runs once more at
  the end of the wait.
---

### Definition

Throttle is used when you want a function to run **at most once in a fixed time interval**.

Best example: scroll or resize event.

### Implementation

```ts
function throttle<T extends (...args: any[]) => void>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let canRun = true;

  return (...args: Parameters<T>) => {
    if (!canRun) return;

    fn(...args);
    canRun = false;

    setTimeout(() => {
      canRun = true;
    }, limit);
  };
}
```

### Usage

```ts
function handleScroll(): void {
  console.log("Scroll event handled");
}

const throttledScroll = throttle(handleScroll, 1000);

window.addEventListener("scroll", throttledScroll);
```

This runs `handleScroll` at most once every 1000ms.

### Real-life scenario

When a user scrolls, hundreds of scroll events fire. Throttling limits expensive operations.
