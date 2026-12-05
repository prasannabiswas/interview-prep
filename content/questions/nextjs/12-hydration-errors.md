---
id: nextjs-hydration-errors
title: Your page logs "Text content does not match server-rendered HTML". How do you find and fix the cause?
alsoAsked: What causes hydration errors (hydration mismatch)?
followUps:
  - q: When is `suppressHydrationWarning` acceptable?
    a: >-
      Only on a single element whose content is expected to differ and cannot be avoided, such as a timestamp or the
      `<html>` class set by a theme script. It only silences that one element and does not fix logic bugs, so do not
      spread it around.
  - q: How would you render something that depends on `localStorage` without a mismatch?
    a: >-
      Render a stable placeholder on the server and on the first client render, then read storage after mount (in
      `useEffect`, or `useSyncExternalStore` with a server snapshot). Another option is loading that component with
      `next/dynamic` and `ssr: false` from a Client Component.
  - q: Can invalid HTML nesting really cause a hydration error?
    a: >-
      Yes. A `<div>` inside a `<p>`, or an `<a>` inside another `<a>`, is repaired by the browser's HTML parser, so the
      DOM React finds on the client differs from what it rendered on the server.
difficulty: medium
tags: [rendering, senior]
order: 12
answer: >-
  Hydration errors happen when server-rendered HTML and client-rendered HTML do not match. Common reasons are using
  `window`, `localStorage`, `Date`, random values, invalid HTML nesting, or rendering different content on server and
  client. I avoid them by keeping server and client render deterministic, moving browser-only code into `useEffect`,
  and avoiding random or time-based values during SSR.
---

### Definition

Hydration errors happen when the HTML generated on the server does not match the first render in the browser. Official Next.js docs list common causes such as incorrect HTML nesting, browser-only APIs like `window` or `localStorage` in render logic, time-dependent APIs like `Date()`, browser extensions modifying HTML, and CSS-in-JS misconfiguration.

### Causes

- Using `Date` directly in render
- Using `Math.random` in render
- Using `window` / `localStorage` during SSR
- Different server/client data
- Invalid HTML nesting
- Theme mismatch

### Real-life scenario

The server renders `Time: 10:00:00`, the browser immediately renders `Time: 10:00:01`, and React sees different content and throws a hydration warning.

### Bad example

```tsx
export default function Page() {
  return <p>{new Date().toLocaleTimeString()}</p>;
}
```

This can cause mismatch because server and client time may differ.

### Safer example

```tsx
"use client";

import { useEffect, useState } from "react";

export default function TimeDisplay() {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    setTime(new Date().toLocaleTimeString());
  }, []);

  return <p>{time}</p>;
}
```
