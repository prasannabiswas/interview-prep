---
id: javascript-memoization
title: The delivery charge for the same pin code is recalculated again and again. How would memoization fix that, and how does it work?
alsoAsked: What is memoization?
followUps:
  - q: How would you build the cache key when the function takes several arguments or objects?
    a: >-
      For a few primitives, join them with a separator that cannot appear in the values, or use nested `Map`s.
      `JSON.stringify` works for plain data, but it is slow on large objects, depends on key order and drops `undefined`
      and functions. For object arguments keyed by identity, a `WeakMap` lets cached entries be garbage collected once
      the object is gone.
  - q: What are the risks of memoizing everything?
    a: >-
      The cache grows without limit, which is a memory leak in a long-lived page or server, so cap it with an LRU limit
      or a TTL. Memoizing an impure function (one that reads the clock, random numbers or outside state) returns stale
      results. And for cheap functions, the lookup costs more than the work it saves.
  - q: How would you memoize an async function such as an API call?
    a: >-
      Cache the promise rather than the resolved value, so concurrent calls with the same key share a single request.
      Remove the entry if the promise rejects, otherwise one network failure is cached forever. This is the same idea as
      request deduplication in libraries like TanStack Query and SWR.
difficulty: medium
tags: [functions, caching, performance]
order: 14
answer: >-
  Memoization means caching the result of an expensive function so repeated calls with the same input are faster. The
  memoized function checks its cache first and only calls the original function for a new input. For example, it
  avoids recalculating the delivery charge for the same pin code again and again.
---

### Definition

Memoization means caching the result of an expensive function so repeated calls with the same input are faster.

```ts
function memoize(fn: (num: number) => number): (num: number) => number {
  const cache: Record<number, number> = {};

  return (num: number): number => {
    if (num in cache) {
      return cache[num];
    }

    const result = fn(num);
    cache[num] = result;
    return result;
  };
}
```

### Example

```ts
const slowSquare = (num: number): number => {
  console.log("Calculating...");
  return num * num;
};

const memoizedSquare = memoize(slowSquare);

console.log(memoizedSquare(5)); // Calculates
console.log(memoizedSquare(5)); // Uses cache
```

### Real-life scenario

If delivery charge for the same pin code is calculated repeatedly, memoization avoids recalculating it again and again.
