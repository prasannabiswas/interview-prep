---
id: javascript-microtask-vs-macrotask
title: Why does a promise callback run before a `setTimeout` with 0 ms, and which APIs end up in each queue?
alsoAsked: Difference between microtask and macrotask queue
followUps:
  - q: Is `setTimeout(fn, 0)` really zero milliseconds?
    a: >-
      No. It means "no earlier than 0 ms", and the callback still waits for the call stack to clear, for every
      microtask, and for any tasks queued ahead of it. Browsers also clamp deeply nested timers to at least 4 ms and
      throttle timers in background tabs, often to once per second or less.
  - q: When would you deliberately use `queueMicrotask` instead of `setTimeout`?
    a: >-
      When something must run after the current synchronous code but before the browser renders or handles the next
      event, such as batching several state changes into one update or making a callback consistently async. Use
      `setTimeout` when you actually want to yield, so the browser can paint and handle input first.
  - q: Is a click handler a macrotask? Does it matter if the click comes from `button.click()` in code?
    a: >-
      A real user click is dispatched by the browser as a task, and the stack is empty between listeners, so microtasks
      queued in one listener run before the next listener. Calling `button.click()` dispatches the event synchronously
      inside your script, so those microtasks wait until all listeners and the calling code have finished. This is a
      classic trick question in event loop rounds.
difficulty: medium
tags: [async, browser]
order: 6
answer: >-
  JavaScript async tasks are divided mainly into two queues. The microtask queue has higher priority and holds
  `Promise.then()`, `queueMicrotask()` and `MutationObserver` callbacks. The macrotask queue has lower priority and holds
  `setTimeout()`, `setInterval()`, I/O events and DOM events. Sync code runs first, then microtasks, then macrotasks, so a
  promise callback runs before a `setTimeout` with 0 ms.
---

### Definition

JavaScript async tasks are divided mainly into two queues.

### Microtask queue

Higher priority queue. Examples:

- `Promise.then()`
- `queueMicrotask()`
- `MutationObserver`

### Macrotask queue

Lower priority queue. Examples:

- `setTimeout()`
- `setInterval()`
- `setImmediate()` (Node.js)
- I/O events
- DOM events

### Example

```ts
setTimeout(() => console.log("Macrotask"), 0);

Promise.resolve().then(() => console.log("Microtask"));

console.log("Sync");
```

Output:

```text
Sync
Microtask
Macrotask
```

### Real-life scenario

Microtasks are like urgent app notifications: “Payment successful, update UI now.”

Macrotasks are like scheduled reminders: “Send a notification after 5 seconds.”
