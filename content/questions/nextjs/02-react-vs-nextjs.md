---
id: nextjs-react-vs-nextjs
title: React is a library and Next.js is a framework. What does that difference mean on a real project?
alsoAsked: Difference between React and Next.js
followUps:
  - q: Are Server Components a Next.js feature or a React feature?
    a: >-
      They are a React feature, but they need a framework or bundler to split server and client code, render on the
      server and stream the result. The Next.js App Router is the most widely used production implementation, which is
      why the two are often confused.
  - q: Your team has a Vite React SPA. What would moving it to Next.js involve?
    a: >-
      You can start by rendering the whole SPA client-only under an optional catch-all route
      (`app/[[...slug]]/page.tsx`), then move routes into the `app` folder one at a time. Expect to fix code that
      touches `window` or `localStorage` during render, rename `VITE_` env vars to `NEXT_PUBLIC_`, and decide which
      components need `"use client"`.
  - q: Does choosing Next.js lock you into Vercel?
    a: >-
      No. `next start` runs on any Node server or container, `output: 'standalone'` produces a minimal folder for
      Docker, and `output: 'export'` gives plain static files. Some features, such as ISR across several instances, need
      extra setup like a shared cache handler when you self-host.
difficulty: easy
tags: [rendering, routing]
order: 2
answer: >-
  React focuses on building UI components. Next.js uses React and adds production features like routing, SSR, SSG,
  API routes, image optimization, caching, and performance improvements.
---

### Definition

React is a **UI library**, while Next.js is a **framework built on React**.

React gives you components. Next.js gives you components plus routing, server rendering, static generation, API handling, image optimization, and project structure.

### Real-life scenario

React is like buying ingredients. Next.js is like getting a full kitchen setup with recipe, gas, oven, and serving system.

### Comparison

| Feature | React | Next.js |
| --- | --- | --- |
| Type | Library | Framework |
| Routing | Need React Router | Built-in file-based routing |
| SEO | Needs extra setup | Better by default with SSR/SSG |
| Backend endpoints | Not built-in | API routes / route handlers |
| Image optimization | Manual | Built-in Image component |
| Rendering | Mostly CSR by default | SSR, SSG, CSR, ISR |

### Example

React route usually needs setup:

```tsx
<Route path="/about" element={<About />} />
```

Next.js route is file-based:

```tsx title="app/about/page.tsx"
export default function AboutPage() {
  return <h1>About Page</h1>;
}
```
