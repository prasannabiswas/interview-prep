---
id: node-streams-backpressure
title: You need to gzip a 5 GB log file and upload it without running out of memory. How do streams and backpressure make that work?
followUps:
  - q: What is wrong with `source.pipe(gzip).pipe(destination)`?
    a: >-
      `pipe()` handles backpressure but not errors. If the file read fails, the other streams are not destroyed and the
      error is not forwarded, so you can leak file descriptors or leave a response hanging, and every stream needs its
      own `'error'` listener. `pipeline` wires all of that up and gives you one promise or callback for the whole
      chain.
  - q: What are the four kinds of streams?
    a: >-
      Readable (a source, such as `fs.createReadStream` or an incoming HTTP request), Writable (a destination, such as
      a file or the HTTP response), Duplex (independent read and write sides, such as a TCP socket) and Transform (a
      Duplex whose output is computed from its input, such as gzip or a CSV parser). In object mode, each chunk is a
      JavaScript value instead of bytes.
  - q: Can you read a stream with `for await`?
    a: >-
      Yes. Readable streams are async iterables, so `for await (const chunk of stream)` reads chunk by chunk and applies
      backpressure naturally, because the next chunk is pulled only when the loop body finishes. `pipeline` also
      accepts async generator functions as transform steps, which is often simpler than writing a `Transform` class.
difficulty: medium
tags: [performance, memory]
order: 7
answer: >-
  Streams process data in chunks, 64 KiB at a time by default for file reads, instead of loading the whole file, so
  memory stays flat whatever the file size. Backpressure is how a fast producer slows down for a slow consumer:
  `write()` returns `false` once the destination's buffer passes its `highWaterMark`, and the source should pause until
  the `'drain'` event. I connect the file read stream, `zlib.createGzip()` and the upload stream with `pipeline` from
  `node:stream/promises`, which handles backpressure, forwards an error from any stage and destroys every stream on
  failure, so nothing leaks.
---

### Definition

A **stream** is an object that produces or consumes data piece by piece over time. Files, HTTP requests and responses, sockets, `zlib` and `crypto` all expose streams, and they are all `EventEmitter`s underneath.

| Type | Role | Examples |
| --- | --- | --- |
| Readable | Source of data | `fs.createReadStream`, `req` in an HTTP server, `process.stdin` |
| Writable | Destination | `fs.createWriteStream`, `res` in an HTTP server, `process.stdout` |
| Duplex | Both, independently | TCP socket |
| Transform | Duplex that changes data | `zlib.createGzip()`, `crypto.createHash` stream, CSV parser |

### Without streams vs with streams

`await readFile('app.log')` tries to hold all 5 GB in memory, and `fs.readFile` refuses files over 2 GiB anyway. With streams, only a few chunks are in memory at once:

```js title="compress-log.mjs"
import { createReadStream, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

await pipeline(
  createReadStream('app.log'),
  createGzip(),
  createWriteStream('app.log.gz'),
);
```

For an upload, the last stage is the upload stream instead; for example, the AWS SDK's `Upload` helper from `@aws-sdk/lib-storage` accepts a readable stream as its `Body`.

### How backpressure works

Every stream has an internal buffer limited by `highWaterMark`. When a writable's buffer is full, `write()` returns `false`; a well-behaved producer stops and waits for `'drain'`. `pipeline` and `pipe` do this for you. If you write manually, you must do it yourself:

```js title="write-lines.mjs"
import { once } from 'node:events';

export async function writeLines(writable, lines) {
  for (const line of lines) {
    if (!writable.write(line)) {
      await once(writable, 'drain');
    }
  }
  writable.end();
  await once(writable, 'finish');
}
```

Ignoring the return value of `write()` still works, but everything piles up in memory when the destination is slow, such as a client on a mobile network.

### Processing line by line

```js title="count-errors.mjs"
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

let errors = 0;
const lines = createInterface({ input: createReadStream('app.log'), crlfDelay: Infinity });

for await (const line of lines) {
  if (line.includes('"level":50')) errors++;
}

console.log(`${errors} error lines`);
```

### Pitfalls

- **`pipe` without error handling.** Use `pipeline`, or handle `'error'` on every stream.
- **Buffering request bodies.** Concatenating `req.on('data')` chunks for large uploads defeats streaming; use a streaming multipart parser such as `busboy` with size limits.
- **Ignoring `write()`'s return value** in hand-written producers.
- **Turning bytes into strings per chunk.** A multi-byte character can be split across chunks; set an encoding on the stream or collect Buffers and decode once.
