---
id: nextjs-hydration
title: The server already sent full HTML. Why does the page still need JavaScript before a button responds to clicks?
alsoAsked: What is hydration?
followUps:
  - q: What does React actually do during hydration?
    a: >-
      It renders the component tree again on the client, but instead of creating DOM nodes it walks the existing server
      HTML and attaches event handlers and state to those nodes. The client render must produce the same output as the
      server; any difference is reported as a hydration error.
  - q: What is selective hydration?
    a: >-
      With streaming SSR and `<Suspense>`, React 18+ hydrates each Suspense boundary independently as soon as its HTML
      and code arrive, instead of waiting for the whole page. If the user clicks inside a boundary that has not hydrated
      yet, React hydrates that one first.
  - q: Do Server Components get hydrated?
    a: >-
      No. Only Client Components ship JavaScript and hydrate. Server Component output arrives as HTML plus an RSC
      payload that tells React where Client Components go and what props they get, so a mostly-server page has much less
      to hydrate.
difficulty: medium
tags: [rendering]
order: 11
answer: >-
  Hydration is when React makes server-rendered HTML interactive on the client by attaching JavaScript event handlers.
---

### Definition

Hydration is the process where React attaches JavaScript behavior and event handlers to HTML that was already rendered by the server. Next.js explains hydration as React converting prerendered HTML into a fully interactive application by attaching event handlers.

### Real-life scenario

A server sends a ready HTML button to the browser. At first, it is visible. After hydration, the button becomes clickable because React attaches the `onClick` behavior.

### Example

```tsx
"use client";

import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState<number>(0);

  return <button onClick={() => setCount((prev) => prev + 1)}>Count: {count}</button>;
}
```

The button appears in HTML, but it becomes interactive after hydration.
