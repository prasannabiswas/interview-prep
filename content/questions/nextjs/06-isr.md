---
id: nextjs-isr
title: A product's price changes every few minutes, but you don't want to rebuild the site each time. How does ISR handle that?
alsoAsked: What is ISR?
followUps:
  - q: "With `revalidate: 60`, does the first visitor after 60 seconds see fresh data?"
    a: >-
      No. It is stale-while-revalidate: that visitor still gets the cached page, and their request triggers a
      regeneration in the background. The next request after it finishes gets the new version. If regeneration fails,
      the last good page keeps being served.
  - q: How do you update a page the moment an editor publishes in the CMS?
    a: >-
      Use on-demand revalidation. A route handler called by the CMS webhook (check a shared secret) runs
      `revalidatePath('/products/123')`, or `revalidateTag` for fetches tagged with `next: { tags: [...] }`. In Next.js
      16, `revalidateTag` takes a cache profile such as `'max'` as its second argument.
  - q: Does ISR still work when you self-host on several servers?
    a: >-
      Not out of the box. The default cache lives on each instance's disk, so instances can serve different versions and
      an on-demand revalidation only reaches one of them. Configure a shared `cacheHandler`, for example backed by
      Redis. With `output: 'export'` there is no server, so ISR does not work at all.
difficulty: medium
tags: [rendering, caching]
order: 6
answer: >-
  ISR is a middle ground between SSG and SSR. It gives static performance but allows content to update in the
  background after a specific interval.
---

### Definition

ISR means **Incremental Static Regeneration**. It allows static pages to be updated after deployment without rebuilding the whole site. Next.js docs describe ISR as a way to update static content without rebuilding the entire site and reduce server load by serving prerendered static pages.

### Real-life scenario

A product page may change price or stock every few minutes. You do not want to rebuild the entire website every time. ISR lets you regenerate only that page after a time interval.

### Example

```tsx title="app/products/page.tsx"
type Product = {
  id: number;
  title: string;
};

async function getProducts(): Promise<Product[]> {
  const response = await fetch("https://dummyjson.com/products", {
    next: {
      revalidate: 60,
    },
  });

  const data = await response.json();
  return data.products;
}

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div>
      <h1>Products</h1>

      {products.map((product) => (
        <p key={product.id}>{product.title}</p>
      ))}
    </div>
  );
}
```

Here, the page can be revalidated every 60 seconds.
