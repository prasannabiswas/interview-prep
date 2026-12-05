---
id: performance-bundle-size
title: Your React app ships a 2 MB JavaScript bundle. How would you find what's in it and shrink it?
alsoAsked: How do you reduce bundle size in a React app?
followUps:
  - q: The analyzer shows two copies of the same library. How does that happen and how do you fix it?
    a: >-
      Usually two dependencies require incompatible versions, so the package manager installs both and the bundler ships
      both. Find the cause with `npm ls <pkg>` or `pnpm why <pkg>`, then upgrade the dependents to a shared range or
      force one version with `overrides` (npm, pnpm) or `resolutions` (Yarn). Common culprits are `lodash` alongside
      `lodash-es`, date libraries, and duplicate React copies in a monorepo.
  - q: How do you stop the bundle from growing back after you shrink it?
    a: >-
      Add a size budget to CI, for example with `size-limit` or the bundler's performance hints, so a PR that adds a
      heavy dependency fails or gets flagged. Check a package's cost on Bundlephobia before installing it, and look at
      the analyzer report on large PRs.
  - q: Is gzip enough, or does Brotli matter?
    a: >-
      Brotli usually compresses JavaScript and CSS noticeably better than gzip, and all modern browsers accept it over
      HTTPS. Pre-compress static assets at build time at a high level and let the CDN serve them. Compression only cuts
      transfer size, though; the browser still parses and executes all the code, so removing code matters more on slow
      phones.
difficulty: medium
tags: [performance, tooling, senior]
order: 5
answer: >-
  I reduce bundle size by removing unused packages and dependencies, using tree shaking, code splitting, lazy loading
  heavy components and routes, importing only needed functions, avoiding large libraries when native JS is enough,
  compressing assets, and checking bundle analyzer reports.
---

### Definition

Bundle size is the amount of JavaScript, CSS, and assets sent to the browser.

### Real-life scenario

If a landing page imports a large chart library even though the chart is not visible initially, users download unnecessary JavaScript.

### Practical ways

- Use dynamic imports
- Code splitting: split code by route
- Lazy load heavy components and routes
- Use tree shaking
- Remove unused dependencies
- Import only required functions
- Analyze bundle size with a bundle analyzer
- Avoid large utility libraries when native JS is enough
- Compress assets

### Bad example

```ts
import _ from "lodash";

const result = _.debounce(() => {
  console.log("Search");
}, 500);
```

This may import more than needed depending on setup.

### Better example

```ts
import debounce from "lodash/debounce";

const result = debounce(() => {
  console.log("Search");
}, 500);
```

### React lazy loading example

```tsx
import React, { lazy, Suspense } from "react";

const AdminPanel = lazy(() => import("./AdminPanel"));

export default function App() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <AdminPanel />
    </Suspense>
  );
}
```
