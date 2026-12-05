---
id: node-memory-leaks
title: Your Node service's memory climbs steadily until the container is OOM-killed every few hours. How do you find and fix the leak?
followUps:
  - q: How would you set `--max-old-space-size` for a container with a 1 GiB memory limit?
    a: >-
      Leave headroom under the container limit for Buffers, native memory, code and thread stacks, for example about
      75%, so `--max-old-space-size=768`. If V8's heap limit is above the container limit, the kernel OOM-kills the
      process before V8 can collect harder or report a heap out-of-memory error with a stack trace. Setting it
      explicitly makes the behaviour predictable instead of relying on defaults.
  - q: How is a memory leak different from high but stable memory?
    a: >-
      A leak keeps growing with time or traffic, doesn't come back down after garbage collection, and eventually hits
      the limit. A process can legitimately use a lot of memory, for example for a cache, and stay flat; V8 also grows
      the heap lazily and doesn't rush to return memory to the OS, so one high RSS reading proves nothing. Look at the
      trend of post-GC heap usage over hours.
  - q: What does comparing two heap snapshots actually show you?
    a: >-
      In Chrome DevTools' Comparison view you pick two snapshots and sort by delta to see which constructors gained
      objects, such as thousands of new closures, `Socket`s or strings. Selecting one shows its retainers, the chain of
      references keeping it alive back to a GC root, such as a module-level `Map` or an emitter's listener array. That
      chain points you to the line of code to fix.
difficulty: hard
tags: [memory, monitoring, senior]
order: 18
answer: >-
  First I confirm it is a leak and where it lives: I graph `heapUsed`, `external` and `rss` from
  `process.memoryUsage()` over time. A heap that keeps growing after garbage collection points at JavaScript objects,
  while a flat heap with rising RSS points at Buffers or native code. Then I take heap snapshots under load, with
  `--inspect` and Chrome DevTools or with `--heapsnapshot-signal` in a staging copy, and compare them to see which
  objects keep growing and what retains them. The usual culprits are unbounded in-memory caches and maps, event
  listeners and intervals that are never removed, closures holding large objects, and queues that grow faster than they
  drain. The fix is to bound or remove that retention, for example an LRU cache with a maximum size, `off()` on
  cleanup or `clearInterval`, and then prove it with a load test where memory levels off.
---

### Step 1: measure the right numbers

```js title="memory-metrics.mjs"
const toMb = (bytes) => Math.round(bytes / 1024 / 1024);

setInterval(() => {
  const { rss, heapUsed, heapTotal, external, arrayBuffers } = process.memoryUsage();
  console.log(JSON.stringify({
    rssMb: toMb(rss),
    heapUsedMb: toMb(heapUsed),
    heapTotalMb: toMb(heapTotal),
    externalMb: toMb(external),
    arrayBuffersMb: toMb(arrayBuffers),
  }));
}, 30_000).unref();
```

| Metric | What it covers | If it grows |
| --- | --- | --- |
| `heapUsed` | Live JavaScript objects | JavaScript leak: caches, listeners, closures |
| `external`, `arrayBuffers` | Buffers and memory owned by C++ objects | Buffers kept around, native addon leaks |
| `rss` | Everything the process holds in RAM | Compare with the above to see where growth is |

### Step 2: take and compare heap snapshots

```bash title="terminal"
# attach Chrome DevTools via chrome://inspect, then Memory → Take snapshot
node --inspect server.js

# write a snapshot whenever the process receives SIGUSR2
node --heapsnapshot-signal=SIGUSR2 server.js
kill -USR2 <pid>

# write snapshots automatically as the heap nears its limit
node --heapsnapshot-near-heap-limit=2 --max-old-space-size=768 server.js
```

Take one snapshot after warm-up, run load for a while, take another, and use the **Comparison** view. A snapshot pauses the process and needs extra memory about the size of the heap, so take it on an instance that is out of rotation. Programmatically, `v8.writeHeapSnapshot()` does the same.

### Step 3: recognise the usual suspects

| Leak | Example | Fix |
| --- | --- | --- |
| Unbounded cache | `const cache = new Map()` keyed by user or URL | `LRUCache` with `max` and `ttl`, or Redis |
| Listener leak | `emitter.on()` per request, no `off()` | Remove on `'close'`, use `once` or an `AbortSignal` |
| Timers | `setInterval` per connection, never cleared | `clearInterval` on cleanup |
| Closures | A callback stored long-term that captures a whole `req` or a big array | Capture only the fields you need |
| Growing queues | In-memory job queue that fills faster than it drains | Backpressure, limits, or a real queue (BullMQ, SQS) |
| Global arrays | Module-level `const recent = []` with only `push` | Cap it or remove it |

### Example

```js title="leaky-cache.mjs"
const cache = new Map();

app.get('/users/:id', async (req, res) => {
  if (!cache.has(req.params.id)) cache.set(req.params.id, await loadUser(req.params.id));
  res.json(cache.get(req.params.id));
});
```

Every user ID ever requested stays in memory forever. Bound it:

```js title="bounded-cache.mjs"
import { LRUCache } from 'lru-cache';

const cache = new LRUCache({ max: 5_000, ttl: 60_000 });
```

### Pitfalls

- **Restarting on a schedule** to hide the leak. It buys time, but the leak usually gets worse as traffic grows.
- **Raising `--max-old-space-size` above the container limit**, which turns a clear V8 error into a silent OOM kill.
- **Taking snapshots in production on a busy instance**, which pauses it and can push it over the limit.
- **Trusting one tool.** Clinic.js HeapProfiler is often suggested, but its README says it is no longer actively maintained; DevTools snapshots and allocation timelines are the dependable baseline.
