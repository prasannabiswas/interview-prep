---
id: javascript-sync-vs-async
title: Given `console.log('A')`, a `setTimeout` logging `B`, then `console.log('C')`, what prints, and what does it say about sync vs async code?
alsoAsked: Synchronous vs asynchronous JavaScript
followUps:
  - q: Is the code inside an `async` function asynchronous from the first line?
    a: >-
      No. An `async` function runs synchronously until its first `await`; only the rest of the function is resumed
      later, as a microtask. So a `console.log` placed before the first `await` prints before the code that follows the
      call.
  - q: A loop over a million rows freezes the UI. Why doesn't wrapping it in a Promise help?
    a: >-
      The Promise executor runs synchronously, so the loop still blocks the main thread; promises change when callbacks
      run, not where the work runs. Real options are moving the work to a Web Worker, or splitting it into chunks and
      yielding to the browser between them (for example with `setTimeout`) so input and rendering can happen.
  - q: If JavaScript is single-threaded, who actually waits for the timer or the network response?
    a: >-
      The host environment. The browser (or libuv in Node) tracks timers and network requests outside the JavaScript
      call stack. When one finishes, its callback is queued, and the event loop runs it once the call stack is empty.
difficulty: easy
tags: [async, senior]
order: 4
answer: >-
  Synchronous JavaScript runs line by line and blocks further execution. Asynchronous JavaScript allows tasks like
  timers, API calls, and promises to complete later without blocking the main thread.
---

### Synchronous

Runs line by line and blocks the next line.

```ts
console.log("A");
console.log("B");
```

### Asynchronous

Does not block execution.

```ts
console.log("A");

setTimeout(() => {
  console.log("B");
}, 1000);

console.log("C");
```

Output:

```text
A
C
B
```
