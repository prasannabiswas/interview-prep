---
id: node-eventemitter
title: How does `EventEmitter` work under the hood, and what is a `MaxListenersExceededWarning` usually telling you?
followUps:
  - q: Should you call `setMaxListeners(0)` to silence the warning?
    a: >-
      Only when many listeners are genuinely expected, such as a shared bus with a known number of subscribers, and
      even then set a specific higher number rather than `0`, which disables the check entirely. If the count grows
      with traffic, it is a leak: remove listeners on cleanup, use `once`, or use the `events.once` and `events.on`
      helpers with an `AbortSignal` so listeners are removed when the signal aborts.
  - q: What happens if an `async` listener throws?
    a: >-
      The listener returns a rejected promise, which `EventEmitter` ignores by default, so it becomes an unhandled
      rejection and crashes the process on modern Node. Either catch inside the listener, or create the emitter with
      `{ captureRejections: true }`, which routes the rejection to the `'error'` event.
  - q: How is `EventEmitter` different from the `EventTarget` that Node also supports?
    a: >-
      `EventTarget` is the web-standard API with `addEventListener`, `Event` objects and a `signal` option for removal,
      and it is what `AbortSignal` uses. `EventEmitter` is Node's own older API with arbitrary listener arguments, the
      special `'error'` event and the max-listeners warning. Most core modules, including streams and HTTP, use
      `EventEmitter`.
difficulty: medium
tags: [async, memory]
order: 11
answer: >-
  `EventEmitter` keeps a map from event names to arrays of listener functions. `emit()` calls those listeners
  synchronously, in the order they were added, on the current call stack, so a slow listener slows down whoever
  emitted. Streams, HTTP servers and sockets are all EventEmitters. `MaxListenersExceededWarning` fires when an emitter
  gets more than 10 listeners for one event, and it nearly always means a leak, such as subscribing inside a request
  handler and never calling `off()`. I also always handle `'error'`: emitting `'error'` with no listener throws, which
  can crash the process.
---

### Definition

`EventEmitter` from `node:events` is Node's implementation of the observer pattern. You register listeners with `on` or `once` and trigger them with `emit`. Much of Node's core is built on it: `http.Server` emits `'request'`, streams emit `'data'` and `'end'`, `process` emits `'exit'` and signal events.

| Method | What it does |
| --- | --- |
| `on(name, fn)` / `addListener` | Adds a listener |
| `once(name, fn)` | Adds a listener that removes itself after one call |
| `off(name, fn)` / `removeListener` | Removes a specific listener; needs the same function reference |
| `emit(name, ...args)` | Calls listeners synchronously; returns `true` if any existed |
| `listenerCount(name)` | Counts listeners, handy in leak checks |
| `events.once(emitter, name)` | Returns a promise for the next event |

### `emit` is synchronous

```js title="emit-order.cjs"
const { EventEmitter } = require('node:events');

const bus = new EventEmitter();
bus.on('order', (id) => console.log('listener', id));

console.log('before');
bus.emit('order', 42);
console.log('after');
```

This prints `before`, `listener 42`, `after`. Events feel asynchronous but are plain function calls; use `setImmediate` or a queue inside the listener if work should happen later.

### A typical leak

A server-sent events endpoint subscribes to a shared emitter on every request:

```js title="order-updates.mjs"
app.get('/orders/:id/updates', (req, res) => {
  res.writeHead(200, { 'content-type': 'text/event-stream' });

  const onUpdate = (order) => {
    if (order.id === req.params.id) res.write(`data: ${JSON.stringify(order)}\n\n`);
  };
  orderEvents.on('updated', onUpdate);

  req.on('close', () => orderEvents.off('updated', onUpdate));
});
```

Without the `req.on('close')` line, every closed connection leaves a listener behind, holding its `res` object in memory. After 10 connections you get the warning; after a day, an out-of-memory crash.

### The `'error'` event

```js title="error-event.cjs"
const { EventEmitter } = require('node:events');

const emitter = new EventEmitter();
emitter.emit('error', new Error('boom'));
```

With no `'error'` listener, `emit` throws the error, and if nothing catches it the process exits. Every stream, socket and custom emitter you create should have an `'error'` handler, or be used through helpers like `pipeline` that handle it for you.

### Waiting for an event with a promise

```js title="wait-for-listening.mjs"
import { once } from 'node:events';
import { createServer } from 'node:http';

const server = createServer().listen(3000);
await once(server, 'listening');
console.log('ready');
```

`events.once` also rejects if the emitter emits `'error'` first.

### Pitfalls

- **Anonymous listeners can't be removed**, because `off` needs the same function reference.
- **`async` listeners** whose rejections nobody catches.
- **Heavy work in listeners** blocks the code that called `emit`.
- **Raising the limit to hide a leak** instead of fixing the missing cleanup.
