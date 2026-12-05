---
id: node-what-is-node
title: Node.js runs your JavaScript on a single thread, yet one process serves thousands of concurrent connections. How?
followUps:
  - q: So is Node.js really single-threaded?
    a: >-
      Your JavaScript runs on one thread per process (or per worker thread), but the process itself has more threads:
      libuv's thread pool (4 by default) for file system, `dns.lookup`, crypto and zlib work, plus V8's threads for
      garbage collection and compilation. Network I/O doesn't use the pool at all; it relies on the operating system's
      non-blocking APIs such as epoll, kqueue or IOCP.
  - q: When would you not choose Node.js for a backend?
    a: >-
      For CPU-bound workloads such as video transcoding, heavy number crunching or ML inference, where each request
      would hold the event loop. You can still use Node as the API layer and push that work to worker threads, a job
      queue, or a service written in a language better suited to it.
  - q: How is Node different from JavaScript in the browser?
    a: >-
      Both run a JavaScript engine with an event loop, but Node has no DOM or `window`. Instead it has `process`,
      `Buffer`, the file system, networking and child processes through modules like `node:fs` and `node:http`. Modern
      Node also ships web-standard APIs such as `fetch`, `URL`, `AbortController`, `structuredClone` and Web Streams, so
      more code now runs in both.
difficulty: easy
tags: [async, concurrency, architecture]
order: 1
answer: >-
  Node.js is a JavaScript runtime built on Google's V8 engine and the libuv library. My code runs on one main thread,
  but I/O such as sockets, files and timers is handed to the operating system or libuv's thread pool, and when it
  finishes, a callback is queued on the event loop. Because a typical API request spends most of its time waiting on a
  database or another service, one thread can juggle thousands of them, as long as no single callback does heavy CPU
  work. That makes Node a strong fit for I/O-bound APIs, real-time apps and backend-for-frontend layers, and a poor fit
  for CPU-heavy work unless that work moves to worker threads or another service.
---

### Definition

Node.js is a **runtime** that lets JavaScript run outside the browser. It is made of three layers:

- **V8** compiles and runs your JavaScript and manages the heap and garbage collection.
- **libuv** provides the event loop, cross-platform non-blocking I/O and a small thread pool.
- **Core modules** such as `node:http`, `node:fs`, `node:crypto` and `node:stream` are JavaScript APIs backed by C++ bindings to libuv, OpenSSL, zlib and the OS.

### How one thread serves many requests

1. A connection arrives; the OS reports that the socket is readable and libuv queues your handler.
2. The handler runs on the main thread and starts a database query. The driver writes to a socket and returns immediately.
3. While that query is in flight, the event loop runs other requests' callbacks.
4. When the reply arrives, the continuation after `await` runs and sends the response.

| | Thread per request | Node.js event loop |
| --- | --- | --- |
| Concurrency model | One OS thread per in-flight request | One thread multiplexes many requests |
| Cost per waiting request | A blocked thread and its stack | A few objects and an open socket |
| While waiting on I/O | The thread sleeps | The thread serves other requests |
| CPU-heavy request | Uses its own thread | Delays every other request unless offloaded |

### Example

A thousand concurrent requests to this server all finish in a fraction of a second, not 50 seconds (1,000 × 50 ms), because the thread is free while each simulated query waits.

```js title="server.mjs"
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';

async function findUser(id) {
  await sleep(50);
  return { id, name: 'Asha' };
}

createServer(async (req, res) => {
  const user = await findUser(req.url.slice(1));
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(user));
}).listen(3000);
```

### Pitfalls

- **Non-blocking applies to I/O only.** A loop over millions of items or `JSON.parse` of a 200 MB string blocks every request for its whole duration.
- **Sync APIs at request time.** `fs.readFileSync` or `crypto.pbkdf2Sync` inside a handler stalls the whole server. They are fine at startup.
- **One process uses one core for JavaScript.** Use more processes (cluster, PM2 or more containers) to use every core.
