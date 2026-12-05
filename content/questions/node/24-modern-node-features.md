---
id: node-modern-features
title: Which modern Node.js features let a new project drop `nodemon`, `dotenv`, `node-fetch` and `ts-node`, and what are their limits?
followUps:
  - q: If Node runs TypeScript, do you still need `tsc`?
    a: >-
      Yes, for type-checking, which Node never does, so run `tsc --noEmit` in CI and rely on your editor. Node only
      erases types: `enum`, `namespace` blocks with runtime code and constructor parameter properties throw
      `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, `tsconfig.json` is ignored (so no `paths` aliases), and imports must use the
      real `.ts` extension. Turning on `erasableSyntaxOnly` and `verbatimModuleSyntax` makes the compiler flag code Node
      can't run.
  - q: What is Node's permission model?
    a: >-
      Starting Node with `--permission` denies file system access, child processes, worker threads and native addons
      unless you grant them with flags such as `--allow-fs-read=./data` or `--allow-child-process`, and code can check
      with `process.permission.has('fs.write')`. It has been stable since Node 22.13 and 23.5. The docs describe it as a
      seat belt that limits mistakes and the blast radius of a compromised dependency, not a sandbox for malicious
      code.
  - q: Is the built-in `fetch` a drop-in replacement for `axios`?
    a: >-
      For most calls, but the semantics differ: `fetch` does not reject on 4xx or 5xx responses, so check `res.ok`; it
      has no default timeout, so pass `signal: AbortSignal.timeout(5000)`; and there are no interceptors, so auth
      headers, retries and logging go in a small wrapper. Connection pooling and proxies are configured through
      undici's dispatcher.
difficulty: easy
tags: [tooling, typescript]
order: 24
answer: >-
  Current LTS versions cover most of what those packages did. `node --watch` restarts on file changes,
  `--env-file=.env` or `process.loadEnvFile()` loads environment files, global `fetch` (built on undici) replaces
  `node-fetch`, and Node runs `.ts` files directly by stripping type annotations, enabled by default since Node 22.18 and
  23.6. Add the built-in `node:test` runner, `node --run` for package scripts, `import.meta.dirname` in ES modules and
  `require()` of ES modules, and a small service can start with almost no dev dependencies. The limits matter: type
  stripping does no type-checking and rejects TypeScript that needs code generation, such as `enum`, `node --run` skips
  `pre` and `post` scripts, and `fetch` has no default timeout.
---

### What replaces what

| Need | Used to install | Built in now | Status |
| --- | --- | --- | --- |
| Restart on file changes | `nodemon` | `node --watch`, `--watch-path` | Stable since Node 22.0 |
| Load `.env` files | `dotenv` | `--env-file`, `--env-file-if-exists`, `process.loadEnvFile()` | No longer experimental since 24.10 and 22.21 |
| HTTP client | `node-fetch`, `axios` | Global `fetch` (undici) | Stable since Node 21 |
| Run TypeScript | `ts-node`, `tsx` | Type stripping for `.ts`, `.mts`, `.cts` | On by default since 22.18 and 23.6; no warning since 24.3 |
| Tests | Jest, Mocha | `node:test`, `node:assert` | Stable since Node 20 |
| Run package scripts | `npm run` | `node --run <script>` | Added in Node 22 |
| `__dirname` in ESM | `fileURLToPath` boilerplate | `import.meta.dirname`, `import.meta.filename` | Stable since 24.0 and 22.16 |
| Load ESM from CommonJS | Dynamic `import()` only | `require(esm)` | No flag since 22.12 and 20.19 |
| WebSocket client | `ws` (client side) | Global `WebSocket` | Stable since 22.4 |

### A dependency-light setup

```json title="package.json"
{
  "type": "module",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.ts",
    "start": "node src/server.ts",
    "test": "node --test",
    "typecheck": "tsc --noEmit"
  }
}
```

```ts title="src/server.ts"
import { createServer } from 'node:http';
import { config, type Config } from './config.ts';

async function fetchStatus(url: string): Promise<number> {
  const res = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`Upstream returned ${res.status}`);
  return res.status;
}

const describe = (c: Config): string => `listening on port ${c.port}`;

createServer(async (req, res) => {
  res.end(String(await fetchStatus(config.apiUrl)));
}).listen(config.port, () => console.log(describe(config)));
```

Two details matter here: the import uses the real `.ts` extension, and the type-only import is marked with `type`, so Node can erase it safely.

### TypeScript syntax Node can and can't run

| Works (erasable) | Throws `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` |
| --- | --- |
| Type annotations, interfaces, type aliases | `enum` |
| Generics, `satisfies`, `as` casts | `namespace` with runtime code |
| `import type`, `export type` | Constructor parameter properties (`constructor(private x: number)`) |
| `readonly` and other modifiers on fields | Legacy `import x = require()` aliases |

Decorators are not supported either. Node also refuses to strip types from files inside `node_modules`, so publish compiled JavaScript.

### Pitfalls

- **Skipping type-checking** because the code runs; Node never checks types.
- **Expecting `tsconfig` paths or JSX** (`.tsx`) to work under type stripping.
- **Assuming `fetch` throws on HTTP errors**, or forgetting a timeout.
- **Using experimental flags in production** without checking their status for the exact Node version you run.
