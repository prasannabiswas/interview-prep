---
id: node-event-loop-phases
title: Walk me through the phases of the Node.js event loop. Where do promise callbacks and `process.nextTick` fit in?
followUps:
  - q: When does the event loop exit?
    a: >-
      When nothing is left that could produce a callback: no active timers, open servers or sockets, pending file
      operations or queued `setImmediate` callbacks. Calling `unref()` on a timer or server tells the loop not to count
      it, which is how a background interval avoids keeping a CLI script alive.
  - q: What does the poll phase do when there is nothing to run?
    a: >-
      It blocks waiting for I/O, but only as long as it can afford to. If `setImmediate` callbacks are queued it moves
      straight on to the check phase; otherwise it waits only until the nearest timer is due. That blocking wait is
      why an idle Node process uses almost no CPU.
  - q: Did the event loop change in recent Node versions?
    a: >-
      Subtly. Since libuv 1.45 (Node 20), timers run after the poll phase in each iteration instead of before it, with
      one timer pass still run before the loop starts. The cycle of phases is the same, but the docs note it can change
      how `setImmediate` callbacks interact with timers in some cases, which is one more reason not to depend on
      cross-phase ordering.
difficulty: medium
tags: [async, concurrency]
order: 2
answer: >-
  The event loop is libuv's loop that keeps a Node process running while there is pending work. Each iteration moves
  through phases, each with its own queue: timers runs due `setTimeout` and `setInterval` callbacks, pending callbacks
  runs some system I/O callbacks deferred from the previous iteration, poll waits for and runs I/O callbacks, check runs
  `setImmediate` callbacks, and close callbacks runs handlers like `socket.on('close')`. Promise callbacks and
  `process.nextTick` are not part of any phase. After every callback, Node drains the `nextTick` queue and then the
  promise microtask queue before it runs the next callback or moves to the next phase.
---

### Definition

The event loop is what lets one JavaScript thread handle many operations: it waits for work to finish (a timer to expire, a socket to receive data, a file read to complete) and then runs the matching callback. It is implemented by **libuv** and keeps running as long as something could still produce a callback.

### The phases

```text
   ┌───────────────────────────┐
┌─>│          timers           │  due setTimeout / setInterval callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │     pending callbacks     │  some system I/O callbacks deferred from the last iteration
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │       idle, prepare       │  internal use only
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │           poll            │  wait for I/O and run its callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │           check           │  setImmediate callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
└──┤      close callbacks      │  e.g. socket.on('close') after destroy()
   └───────────────────────────┘
```

| Queue | Filled by | When it runs |
| --- | --- | --- |
| `nextTick` queue | `process.nextTick` | After the current callback, before promises |
| Microtask queue | `.then`, `await` continuations, `queueMicrotask` | After the `nextTick` queue is empty |
| Timers | `setTimeout`, `setInterval` | Timers phase, once the delay has passed |
| Poll | Completed I/O: sockets, file reads, DNS | Poll phase |
| Check | `setImmediate` | Check phase, right after poll |
| Close | `'close'` events of abruptly destroyed handles | Close callbacks phase |

### Where microtasks run

Microtasks are not a phase. After **each** callback, whichever phase it came from, Node empties the `nextTick` queue, then the promise microtask queue, and repeats until both are empty. Since Node 11 this happens between individual timer and immediate callbacks too, matching browser behaviour.

```js title="phases.cjs"
const fs = require('node:fs');

fs.readFile(__filename, () => {
  console.log('1 readFile callback (poll)');
  setTimeout(() => console.log('5 timeout (timers, next iteration)'), 0);
  setImmediate(() => console.log('4 immediate (check, same iteration)'));
  Promise.resolve().then(() => console.log('3 promise (microtask)'));
  process.nextTick(() => console.log('2 nextTick'));
});
```

The output is always 1, 2, 3, 4, 5. The callback runs in the poll phase, the two microtask queues drain as soon as it returns, the loop then reaches check (`setImmediate`), and the timer waits for the next pass through timers.

### Pitfalls

- **Starving the loop.** Recursive `process.nextTick` or a promise chain that keeps queuing more microtasks never lets the loop reach poll, so I/O stops.
- **Timers are a minimum.** `setTimeout(fn, 0)` is treated as 1 ms, and a busy loop can run it much later.
- **Long callbacks delay every phase.** A 200 ms synchronous handler pushes back every timer, I/O callback and request behind it.
