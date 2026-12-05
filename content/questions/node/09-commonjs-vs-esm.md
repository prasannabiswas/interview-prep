---
id: node-commonjs-vs-esm
title: Your team is moving a CommonJS service to ES modules. What changes, what breaks, and how do the two module systems interoperate?
followUps:
  - q: How do you publish a library that works for both CommonJS and ESM users?
    a: >-
      Use the `exports` field in `package.json` with conditions, for example `"import"` pointing to an ESM build,
      `"require"` pointing to a CommonJS build, and `"types"` for TypeScript. Watch for the dual-package hazard, where
      both copies load in one app and module-level state such as a singleton exists twice. Now that current LTS lines
      can `require()` ES modules, many libraries simply ship ESM only.
  - q: What happens if you `require()` an ES module that uses top-level `await`?
    a: >-
      It throws `ERR_REQUIRE_ASYNC_MODULE`, because `require` is synchronous and cannot wait for the module to finish
      evaluating. Load that module with dynamic `import()` instead, which returns a promise and also works from
      CommonJS.
  - q: Why are ES module imports called static, and why does that matter?
    a: >-
      `import` declarations sit at the top level with string literal specifiers, so Node and bundlers know the whole
      dependency graph before running any code. That enables early errors for missing exports, tree shaking in
      bundlers and live bindings, where importers see updates to an exported `let`. Conditional or computed loading
      needs `import()`.
difficulty: medium
tags: [tooling, architecture]
order: 9
answer: >-
  CommonJS uses `require` and `module.exports`, loads files synchronously and resolves them at run time; ES modules use
  static `import` and `export`, are parsed and linked before any code runs, and support top-level `await`. A file is
  treated as ESM if it ends in `.mjs` or the nearest `package.json` has `"type": "module"`. After switching, relative
  imports need full file extensions, and `require`, `__dirname` and `__filename` no longer exist, so I use
  `import.meta.dirname`, `import.meta.filename` or `createRequire`. For interop, ESM can import CommonJS, where
  `module.exports` becomes the default export, and on current LTS versions (Node 22.12 and later) CommonJS can
  `require()` an ES module as long as it has no top-level `await`.
---

### Side by side

| | CommonJS | ES modules |
| --- | --- | --- |
| Syntax | `require()`, `module.exports` | `import`, `export` |
| Loading | Synchronous, when `require` runs | Whole graph parsed and linked first, then evaluated |
| Which files | `.cjs`, or `.js` without `"type": "module"` | `.mjs`, or `.js` with `"type": "module"` |
| Top-level `await` | No | Yes |
| File path helpers | `__dirname`, `__filename` | `import.meta.dirname`, `import.meta.filename` |
| Relative specifiers | Extension optional (`./db`) | Extension required (`./db.js`) |
| JSON | `require('./data.json')` | `import data from './data.json' with { type: 'json' }` |
| Exported values | Whatever `module.exports` holds | Live bindings |
| Top-level `this` | `module.exports` | `undefined` |

### Migration example

```js title="paths.cjs"
const path = require('node:path');

const templatesDir = path.join(__dirname, 'templates');
const legacyPlugin = require('./legacy-plugin.cjs');

module.exports = { templatesDir, legacyPlugin };
```

```js title="paths.mjs"
import path from 'node:path';
import { createRequire } from 'node:module';

export const templatesDir = path.join(import.meta.dirname, 'templates');

const require = createRequire(import.meta.url);
export const legacyPlugin = require('./legacy-plugin.cjs');
```

`import.meta.dirname` replaces the older `path.dirname(fileURLToPath(import.meta.url))` dance.

### Interop in both directions

```js title="esm-importing-cjs.mjs"
import express from 'express';
import { Router } from 'express';
```

The default import is always `module.exports`. Named imports work when Node's static analysis can detect them in the CommonJS source, which is common but not guaranteed, so the default import is the safe fallback.

```js title="cjs-requiring-esm.cjs"
const { formatPrice } = require('./money.mjs');
const { default: Money } = require('./money.mjs');
```

`require()` of an ES module returns its namespace object, so a default export lives on `.default`. This works without a flag from Node 22.12 (and 20.19), and fails with `ERR_REQUIRE_ASYNC_MODULE` if the module graph uses top-level `await`.

### What usually breaks during a migration

- **Missing extensions.** `import './db'` throws `ERR_MODULE_NOT_FOUND`; write `./db.js`. In TypeScript with `"module": "nodenext"`, you also write the runtime extension in the source.
- **`__dirname` and `require`** in old code and in copy-pasted snippets.
- **Tooling.** Jest's ESM support still needs extra configuration, so teams moving to ESM often switch to Vitest or `node:test`.
- **Monkey-patching and mocking.** Module namespace objects are read-only, so tests that reassign an export need a module-mocking API instead.
- **Mixed `"type"` fields** in a monorepo, where one package's `.js` means ESM and another's means CommonJS.
