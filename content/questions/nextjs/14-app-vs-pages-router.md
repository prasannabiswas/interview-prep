---
id: nextjs-app-vs-pages-router
title: Your team maintains a Pages Router app. What does the App Router change about routing, data fetching and layouts?
alsoAsked: App Router vs Pages Router
followUps:
  - q: Can you migrate incrementally, and what is the catch?
    a: >-
      Yes. `pages/` and `app/` work side by side, so you can move route by route, but the same path cannot exist in
      both. Navigating between a Pages route and an App route is a full page load, and shared layout code is duplicated
      until the migration finishes.
  - q: What replaces `getServerSideProps`, `getStaticProps` and `getStaticPaths`?
    a: >-
      Async Server Components fetch data directly. Caching options on `fetch` and request-time APIs decide whether a
      route is static or dynamic, `revalidate` replaces the ISR option, and `generateStaticParams` replaces
      `getStaticPaths`. `_app` and `_document` become the root `layout.tsx`.
  - q: What gets harder after moving to the App Router?
    a: >-
      There are more concepts to learn: the server/client boundary, serialisable props and the caching model. Libraries
      that rely on React context or browser APIs must be wrapped in `"use client"` components, and runtime CSS-in-JS
      needs extra setup to work with Server Components.
difficulty: medium
tags: [routing, architecture]
order: 14
answer: >-
  Pages Router uses the `pages` directory and older data-fetching methods like `getServerSideProps` and
  `getStaticProps`. App Router uses the `app` directory, supports layouts, server components, route handlers,
  streaming, and modern React features.
---

### Definition

Next.js has two routing systems:

| Router | Folder | Main file style |
| --- | --- | --- |
| Pages Router | `pages/` | `pages/index.tsx`, `pages/api/*` |
| App Router | `app/` | `app/page.tsx`, `layout.tsx`, `route.ts` |

The App Router is the modern routing system built around layouts, server components, route handlers, and advanced routing patterns.

### Real-life scenario

Older Next.js projects may use Pages Router. Newer projects usually use App Router.

### Pages Router example

```tsx title="pages/about.tsx"
export default function AboutPage() {
  return <h1>About Page</h1>;
}
```

### App Router example

```tsx title="app/about/page.tsx"
export default function AboutPage() {
  return <h1>About Page</h1>;
}
```
