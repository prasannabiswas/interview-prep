---
id: node-nexttick-vs-setimmediate
title: A function queues `process.nextTick`, `Promise.then`, `setImmediate` and `setTimeout(fn, 0)` callbacks. What runs first, and why?
followUps:
  - q: Why is it called `nextTick` if it runs before `setImmediate`?
    a: >-
      The names are historical and effectively swapped. `process.nextTick` runs immediately after the current
      operation, before the event loop continues, while `setImmediate` runs in the check phase of the loop. The Node
      docs admit the naming is confusing, but changing it would break too much of the ecosystem.
  - q: When is `process.nextTick` the right tool?
    a: >-
      Mostly inside libraries: to emit an event or call a callback after a constructor or function has returned, so the
      caller has time to attach listeners, or to keep an API consistently asynchronous. In application code,
      `queueMicrotask` or a promise says the same thing more clearly, and recursive `nextTick` calls can starve I/O.
  - q: Does the order change in an ES module?
    a: >-
      Yes, for top-level code. An ES module is evaluated as part of a promise job, so promise callbacks queued at the
      top level run before `process.nextTick` callbacks, and the same lines print `promise` before `nextTick` in a
      `.mjs` file. Inside later callbacks, such as a timer or a request handler, `nextTick` runs first again.
difficulty: medium
tags: [async, concurrency]
order: 3
answer: >-
  Synchronous code always finishes first. Then Node drains the `process.nextTick` queue, then the promise microtask
  queue, and only then returns to the event loop, so `nextTick` runs before `Promise.then`, and both run before any
  timer or immediate. Between `setTimeout(fn, 0)` and `setImmediate` the order depends on where you are: from the main
  module it is not guaranteed, because it depends on whether a millisecond has passed when the loop starts, but inside
  an I/O callback `setImmediate` always wins, because the check phase comes straight after poll. In practice I use
  promises or `queueMicrotask` for "right after this code" and `setImmediate` to yield to pending I/O.
---

### The rule

1. The current synchronous code runs to completion.
2. The `process.nextTick` queue drains, including ticks added while draining.
3. The promise microtask queue drains (`.then`, `await` continuations, `queueMicrotask`).
4. Steps 2 and 3 repeat until both queues are empty.
5. The event loop continues to its next phase: timers, poll, check, and so on.

### Output example (CommonJS main module)

```js title="order.cjs"
console.log('sync 1');
setTimeout(() => console.log('timeout'), 0);
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
console.log('sync 2');
```

```text
sync 1
sync 2
nextTick
promise
immediate   ← these two can swap when queued from the main module
timeout
```

`setTimeout(fn, 0)` becomes a 1 ms timer. Whether `timeout` or `immediate` prints first depends on how long process startup took before the loop checked its timers, so never rely on it.

### Inside an I/O callback the order is fixed

```js title="io-order.cjs"
const fs = require('node:fs');

fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
});
```

This always prints `immediate` then `timeout`. The callback runs in the poll phase; the next phase is check, so the immediate runs before the loop comes back round to timers.

### `await` is a microtask too

```js title="async-order.cjs"
async function main() {
  console.log('A');
  await null;
  console.log('B');
}

main();
process.nextTick(() => console.log('C'));
console.log('D');
```

This prints `A D C B`. Code before the first `await` runs synchronously, and the rest of the function is a promise continuation, so it runs after the `nextTick` callback.

### Comparison

| API | Queue | Runs | Typical use |
| --- | --- | --- | --- |
| `process.nextTick(fn)` | `nextTick` queue | Right after the current operation, before promises | Library code deferring an emit or callback |
| `queueMicrotask(fn)`, `.then` | Microtask queue | After the `nextTick` queue, before the loop continues | "Run after this synchronous code" |
| `setImmediate(fn)` | Check phase | After the current poll phase | Yielding to I/O between chunks of CPU work |
| `setTimeout(fn, 0)` | Timers phase | Once at least 1 ms has passed and the loop reaches timers | Real delays, not "as soon as possible" |

### Pitfalls

- **Starvation.** `function spin() { process.nextTick(spin); }` keeps the loop from ever reaching I/O. Promise chains that keep queuing new microtasks do the same.
- **ES module top level.** Puzzle answers differ between `.cjs` and `.mjs` files, so say which one you are assuming.
- **Using ordering as synchronisation.** If one callback must run after another, chain them with promises or `await` instead of relying on queue order.
