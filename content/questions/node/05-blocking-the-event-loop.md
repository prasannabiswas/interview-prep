---
id: node-blocking-event-loop
title: Your API's p99 latency spikes whenever a CSV export runs. What's happening, how do you prove it, and how do you fix it?
followUps:
  - q: What event loop delay numbers would worry you?
    a: >-
      A healthy, lightly loaded service shows delays of a few milliseconds. If p99 delay climbs into tens or hundreds
      of milliseconds, every request pays that as extra latency, so I chart and alert on it next to request latency.
      Health checks that time out under load are another symptom, because they wait in the same queue as everything
      else.
  - q: Is wrapping the loop in an `async` function or a `Promise` enough to make it non-blocking?
    a: >-
      No. An `async` function runs synchronously until its first `await`, and a `Promise` executor runs synchronously
      too, so the CPU work still holds the thread. It only stops blocking when it is split up with real yields such as
      `setImmediate`, or moved to another thread or process.
  - q: Which common operations block the event loop without looking like loops?
    a: >-
      `JSON.parse` and `JSON.stringify` on large payloads, synchronous `fs`, `zlib` and `crypto` calls, regular
      expressions with catastrophic backtracking on user input (ReDoS), sorting or deduplicating large arrays, and
      rendering big templates. Logging huge objects can hurt too, because serialising them is synchronous.
difficulty: hard
tags: [performance, monitoring, senior]
order: 5
answer: >-
  The export is almost certainly doing CPU-heavy synchronous work on the main thread, such as loading every row into an
  array and building one huge string, and while it runs no other request's callback can execute, so they all queue up.
  I would prove it by measuring event loop delay with `perf_hooks.monitorEventLoopDelay` or the APM's event loop lag
  metric, and by taking a CPU profile with `--cpu-prof` to find the hot function. The fix is to stop holding the thread:
  stream rows from a database cursor through a CSV transform straight into the response, split any remaining CPU work
  into chunks that yield with `setImmediate`, or move it to a worker thread or a background job that emails a download
  link.
---

### What is happening

Node runs your JavaScript on one thread. If the export handler spends 3 seconds mapping 500,000 rows to CSV lines, then for those 3 seconds no other callback runs: requests that arrived in the meantime wait, then all complete late. That is exactly the p99 spike, and it hits every endpoint, not just the export.

```js title="export-blocking.mjs"
app.get('/orders/export', async (req, res) => {
  const rows = await db.query('SELECT * FROM orders');
  const csv = rows.map(toCsvLine).join('\n');
  res.type('text/csv').send(csv);
});
```

The `await` for the query is fine; the `map` and `join` over half a million rows, plus holding all of it in memory, are the problem.

### Proving it

```js title="loop-delay.mjs"
import { monitorEventLoopDelay } from 'node:perf_hooks';

const histogram = monitorEventLoopDelay({ resolution: 20 });
histogram.enable();

setInterval(() => {
  console.log(JSON.stringify({
    loopDelayP50Ms: histogram.percentile(50) / 1e6,
    loopDelayP99Ms: histogram.percentile(99) / 1e6,
    loopDelayMaxMs: histogram.max / 1e6,
  }));
  histogram.reset();
}, 10_000).unref();
```

If the p99 delay jumps from a few milliseconds to seconds exactly when exports run, the loop is blocked. Then find the culprit:

| Tool | What it tells you |
| --- | --- |
| `monitorEventLoopDelay` or APM event loop lag | Whether and when the loop is blocked |
| `node --cpu-prof server.mjs` | Writes a `.cpuprofile` on exit; open it in Chrome DevTools to see the hot functions |
| `node --inspect` + DevTools Performance tab | Record a profile live while you trigger an export |
| Clinic.js Doctor and Flame | Classic diagnosis and flame graphs, but its README says it is no longer actively maintained, so results on new Node versions may be off |
| APM traces (OpenTelemetry, Datadog, New Relic) | Which requests were slow and what they were waiting on in production |

### Fixing it: stream instead of buffering

```js title="export-streaming.mjs"
import { pipeline } from 'node:stream/promises';

app.get('/orders/export', async (req, res) => {
  res.type('text/csv');
  res.attachment('orders.csv');

  await pipeline(
    db.queryStream('SELECT id, total, created_at FROM orders'),
    async function* (rows) {
      yield 'id,total,created_at\n';
      for await (const row of rows) {
        yield `${row.id},${row.total},${row.created_at.toISOString()}\n`;
      }
    },
    res,
  );
});
```

Here `db.queryStream` stands for a cursor-based stream such as `pg-query-stream`. Each row is converted and written as it arrives, backpressure from a slow client pauses the database read, and memory stays flat. Use a CSV library for real exports so commas and quotes are escaped.

### Other fixes

| Fix | When it fits |
| --- | --- |
| Streaming | Lots of data, cheap work per row |
| Chunking with `setImmediate` | Moderate CPU work you can't move elsewhere |
| Worker thread pool (`worker_threads`, `piscina`) | Heavy CPU work such as PDFs, images or large parsing |
| Background job (BullMQ, SQS) | Long exports: return `202 Accepted`, then notify or email a link |

```js title="chunking.mjs"
import { setImmediate as yieldToLoop } from 'node:timers/promises';

export async function processInChunks(items, handle, chunkSize = 1_000) {
  for (let i = 0; i < items.length; i += chunkSize) {
    for (const item of items.slice(i, i + chunkSize)) handle(item);
    await yieldToLoop();
  }
}
```

Each `await yieldToLoop()` lets pending I/O and other requests run before the next chunk.

### Pitfalls

- **Raising the instance count instead of fixing it.** More instances spread the pain, but every instance that runs an export still freezes for its duration.
- **Profiling in development only.** Production data sizes are what trigger the slow path; use the APM or a profile from a staging run with realistic data.
- **Forgetting ReDoS.** One bad regex on a user-supplied string can block the loop for seconds; cap input lengths and avoid nested quantifiers.
