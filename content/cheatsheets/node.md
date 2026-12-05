| Topic | One-line answer |
| --- | --- |
| Node.js | JavaScript runtime on V8 and libuv: one JS thread plus non-blocking I/O, great for I/O-bound services. |
| Event loop phases | timers → pending callbacks → idle/prepare → poll → check → close callbacks, repeated while work remains. |
| Microtasks | After every callback: drain `process.nextTick`, then promise microtasks, before the loop moves on. |
| `nextTick` vs `setImmediate` | `nextTick` runs right after the current operation; `setImmediate` runs in the check phase after poll. |
| libuv thread pool | 4 threads by default (`UV_THREADPOOL_SIZE`, set before startup); used by `fs`, `dns.lookup`, async crypto, zlib. |
| Blocking the loop | Sync CPU work stalls every request; detect with `monitorEventLoopDelay` and `--cpu-prof`, fix by streaming, chunking or offloading. |
| `worker_threads` | Extra JS threads with their own event loops for CPU-heavy work; use a pool. |
| `child_process` | Runs other programs; use `spawn` or `execFile` with argument arrays, never `exec` with user input. |
| `cluster` / PM2 | Several server processes sharing a port on one machine; on Kubernetes, prefer one process per pod. |
| Streams | Process data in chunks; Readable, Writable, Duplex, Transform. |
| Backpressure | `write()` returns `false` when the buffer is full; wait for `'drain'`. `pipeline` handles it. |
| Buffer | Raw bytes (a `Uint8Array` subclass) stored outside the V8 heap; byte length ≠ string length. |
| CommonJS vs ESM | `require`/`module.exports`, sync, `__dirname` vs `import`/`export`, static, top-level `await`, `import.meta.dirname`. |
| `require(esm)` | Works without a flag from Node 22.12; fails with `ERR_REQUIRE_ASYNC_MODULE` on top-level `await`. |
| Module cache | Modules run once and are cached by resolved path, so exported instances act as singletons. |
| EventEmitter | `emit` calls listeners synchronously; an unhandled `'error'` event throws; >10 listeners warns of a leak. |
| Error types | Operational (handle: retry, 4xx/5xx) vs programmer (bug: log, crash, restart). |
| `uncaughtException` | Last resort: log, shut down gracefully, exit non-zero. Unhandled rejections land here by default since Node 15. |
| Express middleware | Ordered `(req, res, next)` chain; error handlers take four arguments and go last. |
| REST basics | Plural nouns, correct status codes, `Idempotency-Key` for POST, cursor pagination, `/v1` versioning. |
| Sessions vs JWT | Sessions are revocable server state; JWTs are self-contained but can't be revoked before expiry. |
| Password storage | Argon2id or bcrypt with the library's `verify`; never plain SHA-256 or encryption. |
| Security basics | Schema validation, parameterised queries, `helmet`, CORS allow-list, rate limits, no secrets in git. |
| Config and logging | Env vars validated at startup; JSON logs to stdout with request IDs and redaction. |
| Memory leaks | Trend `heapUsed` vs `rss`, compare heap snapshots, fix unbounded caches, listeners and timers. |
| Graceful shutdown | On `SIGTERM`: fail readiness, `server.close()`, drain, close DB and Redis, exit, with a hard timeout. |
| Caching with Redis | Cache-aside with TTL, delete on write, jittered TTLs and single-flight against stampedes. |
| Testing | Supertest against an exported app, real test DB, mock external services and time. |
| `npm ci` | Exact, clean install from the lockfile; fails if it is out of sync. Use it in CI and Docker. |
| Modern Node | `--watch`, `--env-file`, global `fetch`, `node:test`, `node --run`, and `.ts` via type stripping (no type-checking). |

| Output puzzle (CommonJS) | Order |
| --- | --- |
| sync, `nextTick`, `Promise.then`, `setTimeout(0)`, `setImmediate` | sync → `nextTick` → promise → timeout or immediate (either order) |
| Same, inside an `fs.readFile` callback | sync → `nextTick` → promise → immediate → timeout |
| Same, at the top level of an `.mjs` file | sync → promise → `nextTick` → timeout or immediate |
