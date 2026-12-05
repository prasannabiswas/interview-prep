---
id: node-libuv-thread-pool
title: Five parallel `crypto.pbkdf2` calls take about twice as long as four. What does that tell you about libuv's thread pool?
followUps:
  - q: Why does `dns.lookup` use the thread pool when `dns.resolve` doesn't?
    a: >-
      `dns.lookup` calls the operating system's `getaddrinfo`, which is blocking and honours `/etc/hosts` and system
      resolver settings, so libuv has to run it on a pool thread. The `dns.resolve*` functions use the c-ares library
      to query DNS servers asynchronously over the network and never touch the pool. Since `http.request` and `fetch`
      resolve hostnames with `dns.lookup` by default, slow DNS can queue up behind (or ahead of) your file reads.
  - q: Can you set `UV_THREADPOOL_SIZE` from inside your code?
    a: >-
      Not reliably. The Node docs say the pool is created during runtime initialisation, before your code runs, so
      assigning `process.env.UV_THREADPOOL_SIZE` at the top of a file is not guaranteed to work. Set it in the
      environment that starts the process, such as the Dockerfile, the PM2 config or
      `UV_THREADPOOL_SIZE=8 node server.js`. libuv caps it at 1024.
  - q: Does a bigger thread pool always help?
    a: >-
      No. CPU-bound tasks like hashing can only run as fast as you have cores, so 64 threads on a 4-core container just
      add context switching and memory. Size it near the core count for CPU work, somewhat higher when the pool is
      mostly waiting on slow disks or DNS, and move heavy CPU work to worker threads or a separate service.
difficulty: medium
tags: [concurrency, performance]
order: 4
answer: >-
  It shows that some asynchronous Node APIs are not non-blocking at the operating-system level. libuv runs them on a
  small thread pool, four threads by default, so the fifth hash has to wait for one of the first four to finish. The
  pool serves the async `fs` APIs, `dns.lookup`, async crypto such as `pbkdf2`, `scrypt` and `randomBytes`, and `zlib`;
  network sockets do not use it. If those tasks dominate, I raise `UV_THREADPOOL_SIZE` before startup to
  roughly match the cores or I/O concurrency I need, and I watch for password hashing starving unrelated file and DNS
  work.
---

### Definition

libuv uses the operating system's event notification (epoll, kqueue, IOCP) for network sockets, which scales to many thousands of connections on the main thread. Some work has no good non-blocking OS API, such as most file system calls, `getaddrinfo`, or CPU-heavy crypto, so libuv runs it on a **shared thread pool** and posts the result back to the event loop.

| Uses the thread pool | Does not |
| --- | --- |
| Async `fs` APIs (except file watchers) | TCP and UDP sockets: `net`, `http`, `https`, `fetch`, most database drivers |
| `dns.lookup()` | `dns.resolve*()` (c-ares) |
| `crypto.pbkdf2`, `scrypt`, `randomBytes`, `randomFill`, `generateKeyPair` | `*Sync` APIs, which run on the main thread and block it |
| Async `zlib` APIs | Timers, `setImmediate`, child process pipes |
| Native addons that use it, such as `bcrypt` and `argon2` | Pure JavaScript code |

### Demo

```js title="pool.cjs"
const crypto = require('node:crypto');

const start = Date.now();
for (let i = 1; i <= 5; i++) {
  crypto.pbkdf2('secret', 'salt', 300_000, 64, 'sha512', () => {
    console.log(`hash ${i} done after ${Date.now() - start} ms`);
  });
}
```

```text
hash 2 done after 64 ms
hash 3 done after 64 ms
hash 1 done after 64 ms
hash 4 done after 68 ms
hash 5 done after 120 ms
```

On a machine with at least five cores, four hashes finish together and the fifth takes about twice as long. Run it with `UV_THREADPOOL_SIZE=5 node pool.cjs` and all five finish together.

### Why it matters in a real service

During a login spike, every request runs an `argon2` or `bcrypt` hash on the pool. Meanwhile, another endpoint reads a template with `fs.readFile`, and an outgoing `fetch` needs a `dns.lookup`. Both queue behind the hashes, so endpoints that have nothing to do with login get slower. The symptom is latency on "unrelated" routes with a quiet event loop and busy CPU.

Fixes, roughly in order:

- Raise `UV_THREADPOOL_SIZE` at startup to about the number of cores you actually have.
- Rate-limit login and other expensive endpoints.
- Cache DNS results or use an HTTP agent with keep-alive, so fewer lookups happen.
- Move heavy CPU work to a worker pool or a dedicated service.

### Pitfalls

- **Assuming async means parallel without limit.** Twenty concurrent `fs.readFile` calls still go through four threads.
- **Setting the variable in code.** Put it in the process environment instead.
- **Oversizing the pool.** More threads than cores does not make CPU work faster.
