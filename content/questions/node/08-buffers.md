---
id: node-buffers
title: What is a `Buffer`, how does it relate to `Uint8Array`, and what goes wrong when you treat binary data as strings?
followUps:
  - q: What is the difference between `Buffer.alloc` and `Buffer.allocUnsafe`?
    a: >-
      `Buffer.alloc(size)` returns zero-filled memory. `Buffer.allocUnsafe(size)` skips the zero-fill for speed, so it
      can contain old data from elsewhere in the process, including secrets, until you overwrite every byte. Only use
      it when you fill the whole buffer immediately; the old `new Buffer(size)` constructor is deprecated for exactly
      this reason.
  - q: Where does Buffer memory show up in `process.memoryUsage()`?
    a: >-
      Mostly under `arrayBuffers` and `external`, not `heapUsed`, because the bytes live outside the V8 heap. A service
      holding many large Buffers can be OOM-killed by its container while heap snapshots look small, so watch `rss`
      too.
  - q: How do you compare two secrets, such as HMAC signatures, held in Buffers?
    a: >-
      With `crypto.timingSafeEqual(a, b)`, because `===` or `buf.equals()` can return as soon as one byte differs and
      leak timing information to an attacker. `timingSafeEqual` throws if the lengths differ, so check
      `a.length === b.length` first and treat a mismatch as a failed comparison.
difficulty: easy
tags: [memory, networking]
order: 8
answer: >-
  A `Buffer` is Node's type for raw bytes: a subclass of `Uint8Array` with helpers for encodings such as `utf8`,
  `base64` and `hex`, and for reading and writing binary numbers. Files, sockets and crypto all hand you Buffers, and
  their memory lives outside the V8 heap. The usual bugs come from mixing bytes and characters: a string's `length` is
  not its byte length, a multi-byte UTF-8 character can be split across two chunks, and calling `toString()` on
  non-text data corrupts it. I use `Buffer.byteLength` for sizes, `Buffer.concat` to join chunks, and decode text once,
  or with a streaming decoder.
---

### Definition

Before JavaScript had typed arrays, Node needed a way to handle TCP packets, files and images, so it introduced `Buffer`. Today `Buffer` extends `Uint8Array`, so any API that accepts a `Uint8Array` accepts a Buffer too, and Buffer adds encoding conversion, `readUInt32BE`-style binary access and helpers like `Buffer.concat`.

### Bytes are not characters

```js title="bytes.cjs"
const price = '₹500';
console.log(price.length);              // 4
console.log(Buffer.byteLength(price));  // 6, because ₹ is 3 bytes in UTF-8

const buf = Buffer.from('héllo', 'utf8');
console.log(buf);                       // <Buffer 68 c3 a9 6c 6c 6f>
console.log(buf.toString('base64'));    // aMOpbGxv
```

Use the byte length for `Content-Length` headers, database column limits and size checks, not `string.length`.

### The split-character bug

Streams deliver arbitrary chunk boundaries. If a multi-byte character straddles two chunks and you decode each chunk separately, it turns into replacement characters:

```js title="split-chunk.cjs"
const bytes = Buffer.from('₹', 'utf8');   // <Buffer e2 82 b9>
const first = bytes.subarray(0, 2);
const second = bytes.subarray(2);

console.log(first.toString() + second.toString());  // ��

const decoder = new TextDecoder();
console.log(decoder.decode(first, { stream: true }) + decoder.decode(second));  // ₹
```

The same bug appears in code that does `body += chunk` on a request. Collect the Buffers and decode once:

```js title="read-body.mjs"
export async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}
```

On a readable stream, `stream.setEncoding('utf8')` also handles split characters for you.

### Common operations

| Task | Code |
| --- | --- |
| String to bytes | `Buffer.from(text, 'utf8')` |
| Bytes to base64 or URL-safe base64 | `buf.toString('base64')`, `buf.toString('base64url')` |
| Join chunks | `Buffer.concat(chunks)` |
| Byte size of a string | `Buffer.byteLength(text)` |
| View part of a buffer without copying | `buf.subarray(start, end)` |
| Zero-filled buffer | `Buffer.alloc(size)` |
| Compare secrets | `crypto.timingSafeEqual(a, b)` |

### Pitfalls

- **`subarray` shares memory.** Changing the view changes the original buffer. (`buf.slice()` behaves the same way and is deprecated in favour of `subarray`, unlike `Uint8Array.prototype.slice`, which copies.)
- **Small views keeping big buffers alive.** Holding a 10-byte `subarray` of a 50 MB buffer keeps all 50 MB in memory; copy it with `Buffer.from(view)` if you keep it long.
- **`allocUnsafe` with partial writes** can send old memory contents to a client.
- **Binary data through `toString()`**, such as an image decoded as UTF-8, is corrupted permanently.
