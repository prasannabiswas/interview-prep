---
id: nextjs-server-vs-client-components
title: On a product page, which parts would you keep as Server Components and which become Client Components, and why?
alsoAsked: Client Component vs Server Component
followUps:
  - q: Can a Client Component render a Server Component?
    a: >-
      It cannot import one, because anything imported from a `"use client"` file becomes client code. It can receive one
      as `children` or another prop, though, so a client-side modal or tabs wrapper can still show server-rendered
      content passed in from a Server Component parent.
  - q: What can a Server Component pass as props to a Client Component?
    a: >-
      Only serialisable values: primitives, plain objects and arrays, `Date`, `Map`, `Set`, promises, JSX and Server
      Actions. Ordinary functions and class instances fail. Passing a promise and unwrapping it with `use()` lets the
      server start fetching without blocking the page.
  - q: Why is putting `"use client"` at the top of a whole page a problem?
    a: >-
      Everything that file imports becomes client code too, so the boundary spreads: data fetching moves to the browser
      and the bundle grows. Push the directive down to the small interactive leaves, such as a button or a form, and
      keep pages and layouts on the server.
difficulty: medium
tags: [components, rendering]
order: 15
answer: >-
  Server Components are best for data fetching and static UI. Client Components are required when we need
  interactivity, browser APIs, state, effects, or event handlers.
---

### Definition

Server Components render on the server and do not send their JavaScript to the browser. Client Components run in the browser and are needed for state, effects, refs, and event handlers. Next.js docs explain Server and Client Components and when to use them together.

### Real-life scenario

A product details page can be a Server Component because it mainly displays data. A quantity selector must be a Client Component because it uses button clicks and state.

### Server Component example

```tsx title="app/products/page.tsx"
export default async function ProductsPage() {
  const response = await fetch("https://dummyjson.com/products");
  const data = await response.json();

  return <h1>Total Products: {data.total}</h1>;
}
```

### Client Component example

```tsx
"use client";

import { useState } from "react";

export default function QuantitySelector() {
  const [quantity, setQuantity] = useState<number>(1);

  return <button onClick={() => setQuantity((prev) => prev + 1)}>Quantity: {quantity}</button>;
}
```
