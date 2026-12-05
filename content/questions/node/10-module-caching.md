---
id: node-module-caching
title: Ten files `require` the same database module, yet its top-level code runs only once. Why, and when does that caching bite you?
followUps:
  - q: How do you get a fresh copy of a module in a test?
    a: >-
      In CommonJS you can `delete require.cache[require.resolve('./config')]` and require it again, and Jest offers
      `jest.resetModules()` and `jest.isolateModules()` for the same purpose. ES modules have no public way to evict a
      module from the cache, so the more robust fix is to export a factory such as `createConfig(env)` instead of
      reading `process.env` at import time.
  - q: Is the module cache shared between worker threads or cluster workers?
    a: >-
      No. Each worker thread and each process has its own module registry, so a module-level cache or connection pool
      is created once per worker. With eight cluster workers and a pool of 10 connections each, the database sees up to
      80 connections.
  - q: How do ES modules handle circular imports differently?
    a: >-
      ES modules link all imports and exports before running code, and importers get live bindings rather than a
      snapshot of an object. A cycle therefore works if the cyclic binding is only used later, for example inside a
      function. Reading an exported `let`, `const` or `class` during evaluation, before the exporting module has run,
      throws a `ReferenceError` instead of silently returning `undefined`.
difficulty: medium
tags: [architecture, testing]
order: 10
answer: >-
  Node caches a module after its first load, keyed by its resolved absolute file path. Every later `require` or
  `import` that resolves to that file gets the same exports without re-running it, which is why exporting a configured
  instance, such as a database pool, behaves like a singleton. It bites in three places: two copies of a package in
  different `node_modules` folders give you two "singletons"; tests that change environment variables keep seeing the
  instance built on first import unless the registry is reset; and circular `require`s can hand a module a
  half-finished exports object.
---

### How `require` resolves and caches

1. **Resolve** the specifier to an absolute path: a built-in such as `node:fs`, a relative file, or a package found by walking up `node_modules` folders.
2. **Check the cache** (`require.cache`) for that path. If found, return its `module.exports` immediately.
3. **Otherwise create the module, store it in the cache before running it**, execute the file and return `module.exports`.

Each CommonJS file is run inside a wrapper function, which is where the "globals" come from:

```js title="module-wrapper.js"
(function (exports, require, module, __filename, __dirname) {
  // your file's code
});
```

### The singleton effect

```js title="db.cjs"
const { Pool } = require('pg');

console.log('creating pool');
module.exports = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
```

```js title="orders-repo.cjs"
const pool = require('./db.cjs');

exports.findOrder = (id) => pool.query('SELECT * FROM orders WHERE id = $1', [id]);
```

However many files require `./db.cjs`, "creating pool" prints once and they all share one pool. That is usually what you want.

### When caching bites

**1. Duplicate package copies.** If two dependencies need incompatible versions of a library, npm installs two copies at different paths. They are cached separately, so `instanceof` checks fail and "global" registries split in two. `npm ls <package>` shows the duplicates.

**2. Configuration frozen at first import.** A module that reads `process.env.FEATURE_X` at the top level keeps the first value forever, which breaks tests that change the variable. Export a function that takes config instead.

**3. Circular dependencies.**

```js title="a.cjs"
const b = require('./b.cjs');

function greet() {
  return 'hello from a';
}

module.exports = { greet };
console.log(b.callA());
```

```js title="b.cjs"
const a = require('./a.cjs');

module.exports = {
  callA() {
    return a.greet();
  },
};
```

Running `node a.cjs` throws `TypeError: a.greet is not a function`. When `b.cjs` requires `a.cjs`, the cached entry for `a` is still the empty object it started with, and `a` later replaces `module.exports` with a new object, so `b` holds a stale reference. Break the cycle by moving shared code into a third module, or require lazily inside the function that needs it.

### Pitfalls

- **Case-insensitive file systems.** On macOS, `require('./Config')` and `require('./config')` can load the same file twice as two modules.
- **Relying on `require.cache` hacks in production** for hot reloading; restart the process instead (`node --watch` in development).
- **Mutable module state across requests.** A module-level array that collects data per request is shared by every user and grows forever.
