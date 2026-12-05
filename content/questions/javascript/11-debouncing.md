---
id: javascript-debouncing
title: Your search box fires an API call on every keystroke. How would you fix it, and how is that different from throttling?
alsoAsked: What is debouncing?
followUps:
  - q: How would you use this `debounce` in a React search component without breaking it?
    a: >-
      Create the debounced function once, with `useMemo` or `useRef`, not on every render; otherwise each render gets a
      fresh timer and nothing is debounced. Add a `cancel` method that clears the timer and call it in the effect
      cleanup, so a pending search doesn't fire after unmount. Debouncing the value with a small `useDebouncedValue`
      hook and fetching in an effect is a common alternative.
  - q: Debouncing cuts the number of requests. Does it stop old responses overwriting new ones?
    a: >-
      No. If the request for `jav` is slower than the one for `java`, it can still arrive last and show stale results.
      Abort the previous request with an `AbortController` before sending the next, or ignore any response whose query
      no longer matches the input.
  - q: What's the difference between a leading and a trailing debounce?
    a: >-
      Trailing, like the version here, runs once after the user stops, which suits search. Leading runs on the first
      call and ignores the rest until things have been quiet for the delay, which suits a Pay or Submit button where you
      want an instant response but no double submits. Lodash's `debounce` supports both through its `leading` and
      `trailing` options.
difficulty: medium
tags: [functions, events, performance, senior]
order: 11
answer: >-
  Debouncing means delaying a function until the user stops performing an action for a specific time. Every new call
  clears the previous timer, so only the final call runs after the delay. Debounce waits until events stop firing,
  while throttle allows execution at fixed intervals. Debounce is best for search input, where we should not call the
  API on every key press.
---

### Definition

Debouncing means delaying a function until the user stops performing an action for a specific time. It runs after the user stops triggering the event.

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

### Example

```ts
const search = debounce((query: string) => {
  console.log("Searching for:", query);
}, 500);

search("j");
search("ja");
search("jav");
search("java");
```

Only the final call runs after 500ms.

### Real-life scenario

Search box autocomplete. You should not call the API on every key press. Wait until the user stops typing.

### Debounce vs throttle

| | Debounce | Throttle |
| --- | --- | --- |
| Runs | After the user stops triggering the event | At most once in a fixed time interval |
| Use case | Search input | Scroll event, resize event |
