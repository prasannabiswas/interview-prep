---
id: javascript-event-loop
title: Walk me through how the event loop orders `console.log`, `setTimeout(fn, 0)` and `Promise.then`. Why does the promise run first?
alsoAsked: What is the event loop?
followUps:
  - q: Where does `await` fit into that ordering?
    a: >-
      Everything after an `await` resumes as a microtask, even when the awaited value is not a promise. So with `async
      function f() { console.log(1); await null; console.log(2); }`, calling `f()` and then `console.log(3)` prints `1`,
      `3`, `2`, and `2` still runs before any pending `setTimeout` callback.
  - q: What happens if a microtask keeps scheduling another microtask?
    a: >-
      The microtask queue is drained completely before the event loop moves on, so a promise chain or `queueMicrotask`
      loop that never ends starves timers, input handling and rendering. The page freezes just like an infinite
      synchronous loop, even though each step is technically async.
  - q: Where does `requestAnimationFrame` run compared with timers and promises?
    a: >-
      rAF callbacks run in the rendering step, just before the browser paints, roughly once per frame, and they pause in
      background tabs. Promise callbacks still run first, right after the current task, while a `setTimeout(fn, 0)` can
      land before or after the next frame. That is why visual updates belong in rAF rather than in timers.
difficulty: hard
tags: [async, browser, senior]
order: 5
answer: >-
  The event loop is the mechanism that allows JavaScript to handle asynchronous tasks even though it runs on a single
  main thread. Synchronous code runs first on the call stack, then microtasks like promises, then macrotasks like
  timers. This is why promises run before `setTimeout`.
---

### Definition

The event loop is the mechanism that allows JavaScript to handle asynchronous tasks even though JavaScript runs on a single main thread.

JavaScript executes synchronous code first, then handles async tasks like promises, timers, API responses, and events.

### Example

```ts
console.log("Start");

setTimeout(() => {
  console.log("Timer");
}, 0);

Promise.resolve().then(() => {
  console.log("Promise");
});

console.log("End");
```

Output:

```text
Start
End
Promise
Timer
```

### Why?

Execution order:

1. Synchronous code runs first.
2. Microtasks run next.
3. Macrotasks run after that.

### Step by step

1. JavaScript runs synchronous code on the call stack.
2. Async tasks are sent to browser/Web APIs.
3. Promise callbacks go to the microtask queue.
4. `setTimeout` callbacks go to the macrotask queue.
5. After the call stack is empty, microtasks run first.
6. Then the browser may render.
7. Then macrotasks run.

### Real-life scenario

Imagine a restaurant cashier.

- The cashier first handles the customer in front of them.
- Then they handle urgent small pending tasks like payment confirmation.
- Then they handle scheduled tasks like delivery pickup.

That is how the event loop manages tasks.
