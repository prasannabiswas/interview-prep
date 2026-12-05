---
id: node-worker-threads-vs-cluster
title: When would you reach for `worker_threads`, `child_process` or `cluster`, and what does each one actually give you?
followUps:
  - q: Why not start a new worker for every request that needs CPU work?
    a: >-
      Each worker boots its own V8 isolate and event loop, which costs noticeable startup time and several megabytes of
      memory, so per-request workers add latency and can exhaust memory under load. Keep a fixed-size pool sized to the
      available cores, for example with `piscina`, and queue tasks onto it.
  - q: In a Kubernetes deployment, do you still need `cluster` or PM2?
    a: >-
      Usually not. The common pattern is one Node process per container, with Kubernetes running more replicas, so the
      orchestrator handles restarts, scaling and load balancing and each pod's CPU and memory limits stay simple.
      `cluster` or PM2 cluster mode makes more sense on plain VMs where you manage the processes yourself.
  - q: How do workers share data with the main thread?
    a: >-
      By default `postMessage` copies data using the structured clone algorithm. For large binary data you can
      transfer an `ArrayBuffer`, which moves ownership without copying, or use a `SharedArrayBuffer` with `Atomics`
      for genuinely shared memory. Ordinary objects can only be copied, never shared.
difficulty: medium
tags: [concurrency, architecture, performance]
order: 6
answer: >-
  All three let you use more than one CPU core, but at different levels. `worker_threads` runs JavaScript on extra
  threads inside the same process, each with its own V8 isolate and event loop, and is meant for CPU-heavy tasks like
  image processing, parsing or compression; workers talk by message passing and can share memory through
  `SharedArrayBuffer`. `child_process` starts a separate OS process, which suits running other programs such as
  `ffmpeg` or a Python script, or isolating risky work. `cluster` forks several copies of your server that share one
  listening port, so it spreads incoming requests across cores but does not make any single task faster.
---

### Comparison

| | `worker_threads` | `child_process` | `cluster` |
| --- | --- | --- | --- |
| Unit | Thread inside the same process | Separate OS process (any program) | Separate Node processes (built on `child_process.fork`) |
| Memory | Own V8 heap; can share `SharedArrayBuffer` | Fully separate | Fully separate |
| Communication | `postMessage`, `MessageChannel`, shared memory | stdio pipes; IPC channel with `fork` | IPC between primary and workers |
| If it crashes | The `Worker` emits `'error'`; the process survives if you handle it | Parent survives and sees the exit code | Primary sees `'exit'` and can fork a replacement |
| Best for | CPU-heavy JavaScript | Running other binaries or scripts, isolation | Using all cores for an HTTP server on one machine |

### Worker thread example

```js title="run-in-worker.mjs"
import { Worker } from 'node:worker_threads';

export function runInWorker(workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./count-primes.mjs', import.meta.url), { workerData });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with exit code ${code}`));
    });
  });
}
```

```js title="count-primes.mjs"
import { parentPort, workerData } from 'node:worker_threads';

function countPrimes(limit) {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) {
        prime = false;
        break;
      }
    }
    if (prime) count++;
  }
  return count;
}

parentPort.postMessage(countPrimes(workerData.limit));
```

While the worker counts, the main thread keeps serving requests. In production, reuse a pool instead of creating a worker per call.

### Cluster example

```js title="cluster.mjs"
import cluster from 'node:cluster';
import { availableParallelism } from 'node:os';
import { createServer } from 'node:http';

if (cluster.isPrimary) {
  for (let i = 0; i < availableParallelism(); i++) cluster.fork();

  cluster.on('exit', (worker, code, signal) => {
    console.log(`worker ${worker.process.pid} died (${signal ?? code}), starting a new one`);
    cluster.fork();
  });
} else {
  createServer((req, res) => res.end(`handled by ${process.pid}\n`)).listen(3000);
}
```

The primary owns the listening socket and, on every platform except Windows, hands new connections to workers round-robin.

### Child process: pick the right function

| Function | Shell? | Output | Use it for |
| --- | --- | --- | --- |
| `spawn(cmd, args)` | No | Streams | Long-running commands, large output (`ffmpeg`) |
| `execFile(file, args)` | No | Buffered | Short commands with small output |
| `exec(command)` | Yes | Buffered | Trusted, fixed shell one-liners only |
| `fork(modulePath)` | No | IPC channel | Running another Node script that you message |

Never build an `exec` string from user input: `exec('convert ' + filename)` is a command injection. Pass arguments as an array to `spawn` or `execFile`.

### Pitfalls

- **Expecting shared state.** Cluster workers and worker threads do not share module-level variables, caches or sessions; that state must move to Redis or a database.
- **Using workers for I/O.** Database calls and HTTP requests are already non-blocking; workers only help CPU-bound work.
- **Forgetting the multiplier.** Eight cluster workers with a database pool of 10 each open up to 80 connections.
