---
id: nextjs-dynamic-routing
title: How would you build `/products/[id]` so one file serves every product page, and how do you read the `id`?
alsoAsked: What is dynamic routing?
followUps:
  - q: Why is `params` a Promise in recent Next.js versions?
    a: >-
      Since Next.js 15, `params` and `searchParams` are async so Next.js can start rendering the parts of a page that do
      not need them. Next.js 16 removed the old synchronous access, so you `await params` in a Server Component, or
      unwrap it with React's `use()` (or call `useParams()`) in a Client Component.
  - q: How do you match `/docs/a/b/c` with a single route?
    a: >-
      Use a catch-all segment, `[...slug]`, which gives `slug` as an array such as `['a', 'b', 'c']`; it does not match
      `/docs` itself. An optional catch-all, `[[...slug]]`, also matches `/docs`, with `slug` undefined.
  - q: What should happen when someone visits `/products/999` and that product doesn't exist?
    a: >-
      Call `notFound()` from `next/navigation` after the lookup. It renders the nearest `not-found.tsx` with a 404
      status. If every valid id is known at build time, `generateStaticParams` with `dynamicParams = false` makes
      unknown ids return 404 automatically.
difficulty: easy
tags: [routing]
order: 9
answer: >-
  Dynamic routing allows us to create routes with variable parameters using square brackets. It is useful for product
  details, user profiles, blog posts, and order detail pages.
---

### Definition

Dynamic routing means creating routes where part of the URL is variable.

### Real-life scenario

For ecommerce product pages, you cannot manually create a route for every product. You use a dynamic route like `/products/[id]`.

### Example

```text
app/
  products/
    [id]/
      page.tsx
```

This handles `/products/1`, `/products/2` and `/products/iphone-15`.

### TypeScript example

```tsx title="app/products/[id]/page.tsx"
type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;

  return <h1>Product ID: {id}</h1>;
}
```
