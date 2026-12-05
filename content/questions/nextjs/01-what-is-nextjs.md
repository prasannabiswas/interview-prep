---
id: nextjs-what-is-nextjs
title: What does Next.js add on top of React, and when would you choose it over a plain React SPA?
alsoAsked: What is Next.js?
followUps:
  - q: If you were building an internal admin dashboard behind a login, would you still pick Next.js?
    a: >-
      It is optional there. SEO does not matter behind a login, so a plain React SPA (for example with Vite) works
      fine. Next.js still helps if you want file-based routing, route handlers as a backend-for-frontend, or Server
      Components to keep heavy data logic off the client.
  - q: Is the Next.js server a replacement for your backend API?
    a: >-
      Not usually. The Next.js server renders pages and can host small endpoints (route handlers, server actions), but
      most teams keep business logic in a separate API and use Next.js as the rendering and backend-for-frontend layer.
  - q: Does a Next.js app always need a Node server in production?
    a: >-
      Only for features that run at request time: SSR, ISR, route handlers and proxy. A fully static site can be built
      with `output: 'export'` and hosted on any static host or CDN.
difficulty: easy
tags: [rendering, routing]
order: 1
answer: >-
  Next.js is a full-stack React framework that helps build fast, SEO-friendly, scalable applications. It supports
  server-side rendering, static generation, client-side rendering, API routes or route handlers, file-based routing,
  image optimization, and server components.
note: >-
  The code samples in this deck drop the doc's `: JSX.Element` return types. React 19 removed the global `JSX`
  namespace, so those annotations no longer compile in a fresh Next.js app, and component return types are optional anyway.
---

### Definition

Next.js is a **React framework** used to build production-ready web applications. React mainly handles UI, but Next.js adds routing, rendering strategies, API endpoints, image optimization, server components, middleware/proxy, caching, and performance features on top of React. Next.js describes itself as “the React Framework for the Web.”

### Real-life scenario

If React is like the engine of a car, Next.js is the complete car with engine, wheels, dashboard, routing, security, optimization, and deployment-ready structure.

### Example

```tsx title="app/page.tsx"
export default function HomePage() {
  return <h1>Welcome to Next.js</h1>;
}
```

This file automatically becomes the `/` route.
