---
id: performance-code-splitting
title: Customers download your admin panel's code even though they never open it. How does code splitting fix that?
alsoAsked: What is code splitting?
followUps:
  - q: Should you split by route or by component?
    a: >-
      Start with routes, because each page is a natural boundary and frameworks like Next.js or React Router's lazy
      routes handle it for you. Then split heavy components that are not needed for the first render, such as a
      rich-text editor, chart or modal. Splitting tiny components just adds requests and loading states without saving
      much.
  - q: What does splitting cost the user, and how do you hide it?
    a: >-
      The chunk downloads only when needed, so the user may see a spinner on navigation or when opening a feature.
      Prefetch likely next chunks on hover or when the browser is idle, by calling the dynamic `import()` early or with
      `<link rel="prefetch">`. Prefetch only high-probability paths, because prefetching everything wastes data on
      mobile and undoes the split.
  - q: After a deploy, some users hit a `ChunkLoadError`. Why?
    a: >-
      Their open tab still references chunk file names from the previous build, and the deploy removed those files. Keep
      older hashed assets on the CDN for a while after each release, and catch failed dynamic imports to reload the page
      once or prompt the user to refresh.
difficulty: medium
tags: [performance, tooling, senior]
order: 6
answer: >-
  Code splitting reduces initial bundle size by loading only the code required for the current page or feature. It
  improves page load speed and is commonly done using dynamic imports and lazy loading.
---

### Meaning

Code splitting means breaking a large JavaScript bundle into smaller chunks that load only when needed.

### Example

```tsx
import React, { lazy, Suspense } from "react";

const AdminPage = lazy(() => import("./AdminPage"));

export default function App() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <AdminPage />
    </Suspense>
  );
}
```
