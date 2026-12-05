---
id: javascript-throttling
title: Your scroll handler fires hundreds of times a second and the page stutters. How does throttling help, and how is that unlike debouncing?
alsoAsked: What is throttling?
followUps:
  - q: With this throttle the last scroll event can be dropped. How would you make sure the final position is handled?
    a: >-
      Add a trailing call. When a call arrives during the wait, save its arguments, and when the timer ends, run the
      function once more with the latest saved arguments if there are any. That is what Lodash's `throttle` does by
      default with `trailing: true`, so the UI ends up matching where the user actually stopped.
  - q: For scroll-driven visual updates, why might `requestAnimationFrame` beat a time-based throttle?
    a: >-
      rAF runs your update at most once per frame, just before paint, so it follows the screen's refresh rate instead of
      an arbitrary interval and pauses in background tabs. A common pattern is to set a flag in the scroll listener and
      schedule one rAF callback only if none is already pending.
  - q: Do you even need a throttled scroll listener for lazy loading or infinite scroll?
    a: >-
      Usually not. `IntersectionObserver` tells you when an element, such as an image or a sentinel at the end of a
      list, enters the viewport, without running code on every scroll event. For listeners you do keep, pass `{ passive:
      true }` so the browser doesn't wait for your handler before scrolling.
difficulty: medium
tags: [functions, events, performance, senior]
order: 12
answer: >-
  Throttling means allowing a function to run at most once in a fixed time interval. Debounce waits until events stop
  firing, while throttle allows execution at fixed intervals. Throttle is best for scroll and resize events, which can
  fire hundreds of times per second.
note: >-
  This throttle runs the first call and drops every call made during the wait, including the last one (there is no
  trailing call). Lodash’s `throttle` has a `trailing` option (on by default) that also runs the last call when the
  interval ends.
---

### Definition

Throttling means allowing a function to run at most once in a fixed time interval.

```ts
function throttle<T extends (...args: any[]) => void>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;

      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}
```

### Example

```ts
const handleScroll = throttle(() => {
  console.log("Scroll event handled");
}, 1000);
```

### Use cases

- Scroll event
- Resize event

### Real-life scenario

Scroll events can fire hundreds of times per second. Throttling ensures your function runs only once every fixed interval.
