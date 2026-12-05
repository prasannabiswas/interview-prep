---
id: performance-tree-shaking
title: A utility file exports 20 functions but the page uses two. What decides whether the other 18 end up in the bundle?
alsoAsked: What is tree shaking?
followUps:
  - q: Why does tree shaking need ES modules rather than CommonJS?
    a: >-
      `import` and `export` are static, so the bundler can see at build time exactly which exports are used. `require`
      and `module.exports` can be dynamic, with computed names or conditional requires, so the bundler cannot safely
      drop anything. That is why libraries ship ESM builds, such as `lodash-es` alongside `lodash`.
  - q: What does the `sideEffects` field in `package.json` do?
    a: >-
      It tells the bundler which files are safe to drop entirely when none of their exports are used. `"sideEffects":
      false` marks the whole package as pure, while a list such as `["*.css"]` keeps files that do work just by being
      imported, like global styles or polyfills. Marking a file with real side effects as pure silently removes it from
      the build.
  - q: You import one function, yet the whole library ends up in the bundle. Why?
    a: >-
      Common causes are a CommonJS-only build, a barrel `index` file that re-exports modules with top-level side
      effects, or a package without a `sideEffects` flag. Unused code is also only removed in production builds, so
      check the production bundle in the analyzer. The fix is usually the package's ESM entry or a per-function import
      path.
difficulty: easy
tags: [performance, tooling, senior]
order: 7
answer: >-
  Tree shaking is a build optimization technique that removes unused exports from the final JavaScript bundle. It works
  best with ES modules using `import` and `export`.
---

### Definition

Tree shaking is the process of removing unused code from the final production bundle.

### Real-life scenario

Suppose a utility file exports 20 functions, but your page uses only 2. Tree shaking removes the unused 18 functions if the code is written in a tree-shakable way.

### Example

```ts title="mathUtils.ts"
export function add(a: number, b: number): number {
  return a + b;
}

export function multiply(a: number, b: number): number {
  return a * b;
}
```

```ts title="app.ts"
import { add } from "./mathUtils";

console.log(add(2, 3));
```

Only `add` is used, so in production the unused `multiply` function can be removed.
