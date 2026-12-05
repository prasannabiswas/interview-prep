---
id: nextjs-ssg
title: Why would you statically generate a blog or marketing page at build time instead of rendering it per request?
alsoAsked: What is Static Site Generation?
followUps:
  - q: How do you statically generate dynamic routes like `/blog/[slug]`?
    a: >-
      Export `generateStaticParams` returning the list of slugs, and Next.js builds each one during `next build`.
      `dynamicParams` controls slugs that were not in the list: `true` (the default) renders them on first request and
      caches them, `false` returns a 404.
  - q: Content changes after deploy. Do you need a full rebuild every time?
    a: >-
      No. Add time-based revalidation (`revalidate`) or call `revalidatePath` / `revalidateTag` from a CMS webhook, and
      Next.js regenerates only the affected pages. That is ISR, and it keeps the speed of static pages without
      rebuilding the whole site.
  - q: Can a statically generated page still be interactive or show user-specific data?
    a: >-
      Yes. Static describes only how the HTML is produced. Client Components on the page still hydrate in the browser
      and can fetch user-specific data there, for example a static product page with a client-side cart button and
      "recently viewed" list.
difficulty: easy
tags: [rendering]
order: 4
answer: >-
  SSG generates HTML at build time. It is best for pages where content does not change often, such as blogs,
  documentation, marketing pages, and product landing pages.
---

### Definition

Static Site Generation, or SSG, means HTML is generated at build time and reused for requests. Next.js documentation says statically generated page HTML is created during `next build` and can be cached by a CDN.

### Real-life scenario

A blog article, privacy policy page, landing page, or documentation page does not change every second. So generating it once during build makes it very fast.

### Example

```tsx title="app/about/page.tsx"
export default function AboutPage() {
  return (
    <main>
      <h1>About Company</h1>
      <p>This page can be statically generated.</p>
    </main>
  );
}
```
